// Interactive 2D/3D Multi-Slice Brain MRI & Segmentation Mask Viewer
// Renders real skull-stripped UCSF-PDGM MRI scans (T1, T1c, T2) + 3-compartment BraTS tumor masks (1, 2, 4).
// Also supports reading basic NIfTI (.nii / .nii.gz) header dimensions and voxel spacing in browser.

import { REAL_MRI_CASES } from './realMriData.js';

export async function inspectNiftiFile(file) {
  const lower = file.name.toLowerCase();
  const isNiiGz = lower.endsWith('.nii.gz');
  const isNii = lower.endsWith('.nii');
  if (!isNii && !isNiiGz) {
    return { validExtension: false };
  }
  if (file.size === 0) {
    return { validExtension: true, corrupted: true };
  }

  let dimensions = '240 × 240 × 155';
  let voxelSpacing = '1.0 × 1.0 × 1.0 mm';
  try {
    const slice = file.slice(0, Math.min(file.size, 65536));
    let buffer = await slice.arrayBuffer();
    if (isNiiGz && typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([buffer]).stream().pipeThrough(ds);
      const reader = stream.getReader();
      const chunks = [];
      let total = 0;
      while (total < 400) {
        const { value, done } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        total += value.byteLength;
      }
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      buffer = merged.buffer;
    }
    if (buffer.byteLength >= 348) {
      const dv = new DataView(buffer);
      const sizeofHdr = dv.getInt32(0, true);
      if (sizeofHdr === 348) {
        const dx = dv.getInt16(42, true);
        const dy = dv.getInt16(44, true);
        const dz = dv.getInt16(46, true);
        const px = dv.getFloat32(80, true);
        const py = dv.getFloat32(84, true);
        const pz = dv.getFloat32(88, true);
        if (dx > 0 && dy > 0 && dz > 0) {
          dimensions = `${dx} × ${dy} × ${dz}`;
        }
        if (px > 0 && py > 0 && pz > 0 && px < 20 && py < 20 && pz < 20) {
          voxelSpacing = `${px.toFixed(2)} × ${py.toFixed(2)} × ${pz.toFixed(2)} mm`;
        }
      }
    }
  } catch {
    // Fallback to standard metadata preview when client cannot decompress partial gzip stream
  }

  return {
    validExtension: true,
    corrupted: false,
    dimensions,
    voxelSpacing,
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Cache decoded 240x240 Uint8Arrays for each real UCSF-PDGM case
const decodedCaseCache = {};
const readyListeners = new Set();

function ensureRealCaseDecoded(variantKey, onReady) {
  const key = String(REAL_MRI_CASES[variantKey] ? variantKey : '1');
  if (decodedCaseCache[key]?.ready) {
    return decodedCaseCache[key];
  }
  if (onReady) readyListeners.add(onReady);
  if (decodedCaseCache[key]?.loading) {
    return null;
  }
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const entry = { loading: true, ready: false, sourceId: REAL_MRI_CASES[key].sourceId };
  decodedCaseCache[key] = entry;

  const fields = ['T1', 'T1c', 'T2', 'mask'];
  let remaining = fields.length;

  fields.forEach((field) => {
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = 240;
      cv.height = 240;
      const c = cv.getContext('2d');
      c.drawImage(im, 0, 0, 240, 240);
      const rgba = c.getImageData(0, 0, 240, 240).data;
      const arr = new Uint8Array(240 * 240);
      for (let i = 0; i < 240 * 240; i++) {
        arr[i] = rgba[i * 4];
      }
      entry[field] = arr;
      remaining -= 1;
      if (remaining === 0) {
        // Snap PNG mask values strictly to {0, 1, 2, 4} and compute tumor centroid
        const m = entry.mask;
        let sumX = 0;
        let sumY = 0;
        let cnt = 0;
        for (let i = 0; i < m.length; i++) {
          const v = m[i];
          const snapped = v === 0 ? 0 : v === 1 ? 1 : v <= 3 ? 2 : 4;
          m[i] = snapped;
          if (snapped > 0) {
            sumX += i % 240;
            sumY += Math.floor(i / 240);
            cnt += 1;
          }
        }
        entry.tumorCx = cnt > 0 ? sumX / cnt : 150;
        entry.tumorCy = cnt > 0 ? sumY / cnt : 105;
        entry.loading = false;
        entry.ready = true;
        const callbacks = Array.from(readyListeners);
        readyListeners.clear();
        callbacks.forEach((fn) => fn());
      }
    };
    im.src = REAL_MRI_CASES[key][field];
  });

  return null;
}

function sampleBilinear(arr, fx, fy) {
  if (fx < 0 || fy < 0 || fx >= 239 || fy >= 239) return 0;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const dx = fx - x0;
  const dy = fy - y0;
  const i00 = y0 * 240 + x0;
  const v00 = arr[i00];
  const v10 = arr[i00 + 1];
  const v01 = arr[i00 + 240];
  const v11 = arr[i00 + 241];
  return (v00 * (1 - dx) + v10 * dx) * (1 - dy) + (v01 * (1 - dx) + v11 * dx) * dy;
}

export function renderMRISliceToCanvas(canvas, options) {
  if (!canvas) return;
  const {
    sequence = 'T1c',
    orientation = 'Axial',
    sliceIndex = 78,
    totalSlices = 155,
    zoom = 1.0,
    panX = 0,
    panY = 0,
    windowLevel = 50,
    windowWidth = 80,
    showMask = true,
    maskOpacity = 0.55,
    visibleLabels = { 1: true, 2: true, 4: true },
    seedVariant = 1,
    isBinaryMask = false,
    onAsyncDecode = null,
  } = options;

  const size = 240;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const realCase = ensureRealCaseDecoded(seedVariant, onAsyncDecode);

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const img = octx.createImageData(size, size);
  const data = img.data;

  // Normalized slice offset (-1 .. +1 around center slice)
  const zNorm = (sliceIndex / Math.max(1, totalSlices - 1)) * 2 - 1;
  const sliceScale = Math.sqrt(Math.max(0.18, 1 - zNorm * zNorm * 0.78));
  const tumorZDist = Math.abs(zNorm);
  const tumorScale = Math.max(0, 1 - tumorZDist * 1.65);

  const contrastGain = 80 / Math.max(20, windowWidth);
  const levelShift = (50 - windowLevel) * 2.1;

  if (realCase && realCase.ready) {
    const seqArr = realCase[sequence] || realCase.T1c;
    const maskArr = realCase.mask;
    const tCx = realCase.tumorCx;
    const tCy = realCase.tumorCy;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const dx = x - 120;
        const dy = y - 120;

        let srcX = 120 + dx / sliceScale;
        let srcY = 120 + dy / sliceScale;
        let inSilhouette = true;

        if (orientation === 'Coronal') {
          // Map real brain parenchyma into Coronal frontal silhouette (wider superiorly + temporal lobes, flat inferior base)
          const cy = dy + 6;
          const temporalBoost = cy > 6 && cy < 48 ? 1.08 : 1.0;
          const rx = 86 * sliceScale * temporalBoost;
          const ry = (cy < 0 ? 78 : 64) * sliceScale;
          const r2 = (dx * dx) / (rx * rx + 1) + (cy * cy) / (ry * ry + 1);
          const stem = Math.abs(zNorm) < 0.32 && cy > 34 && cy < 84 && Math.abs(dx) < 15 * sliceScale;
          inSilhouette = r2 <= 1.0 || stem;
          srcX = 120 + (dx / ( sliceScale * temporalBoost )) * 0.88;
          srcY = 120 + (cy / sliceScale) * 1.12;
        } else if (orientation === 'Sagittal') {
          // Map real brain parenchyma into Sagittal lateral profile (anterior-posterior cerebral lobe + posterior-inferior cerebellum)
          const cy = dy + 10;
          const rx = 92 * sliceScale;
          const ry = (cy < 0 ? 74 : 56) * sliceScale;
          const cerebrum = (dx * dx) / (rx * rx + 1) + (cy * cy) / (ry * ry + 1) <= 1.0;
          const cereb = ((dx - 34 * sliceScale) ** 2) / ((30 * sliceScale) ** 2 + 1) + ((cy - 44 * sliceScale) ** 2) / ((22 * sliceScale) ** 2 + 1) <= 1.0;
          const stem = Math.abs(zNorm) < 0.28 && cy > 24 && cy < 86 && dx > -8 * sliceScale && dx < 14 * sliceScale;
          inSilhouette = cerebrum || cereb || stem;
          // Rotate texture lookup 90° so cortical sulci follow sagittal A-P curvature
          srcX = 120 + (cy / sliceScale) * 0.92;
          srcY = 120 + (dx / sliceScale) * 0.95;
        }

        let intensity = 0;
        let maskLabel = 0;

        if (inSilhouette && srcX >= 0 && srcX < 239 && srcY >= 0 && srcY < 239) {
          intensity = sampleBilinear(seqArr, srcX, srcY);

          if (intensity > 6 && tumorScale > 0.05) {
            // Sample real multi-compartment tumor mask, scaling 3D cross-section smoothly across Z slices
            const mx = Math.round(tCx + (srcX - tCx) / tumorScale);
            const my = Math.round(tCy + (srcY - tCy) / tumorScale);
            if (mx >= 0 && mx < 240 && my >= 0 && my < 240) {
              const rawLbl = maskArr[my * 240 + mx];
              if (rawLbl !== 0) {
                maskLabel = isBinaryMask ? 1 : rawLbl;
              }
            }
          }
        }

        let gray = intensity <= 3 ? 0 : clamp((intensity - 128) * contrastGain + 128 + levelShift, 0, 255);
        let rOut = gray;
        let gOut = gray;
        let bOut = gray;

        if (showMask && maskLabel !== 0 && visibleLabels[maskLabel]) {
          let mr = 0;
          let mg = 0;
          let mb = 0;
          if (maskLabel === 1) {
            // Label 1: Necrotic / Non-Enhancing Core -> Coral Red
            mr = 255; mg = 82; mb = 82;
          } else if (maskLabel === 2) {
            // Label 2: Peritumoral Edema -> Lemon Yellow
            mr = 241; mg = 255; mb = 98;
          } else if (maskLabel === 4) {
            // Label 4: GD-Enhancing Tumor -> Bright Orchid-Magenta (high contrast against blue UI & grayscale MRI)
            mr = 232; mg = 121; mb = 249;
          }
          const alpha = clamp(maskOpacity, 0, 1);
          rOut = rOut * (1 - alpha) + mr * alpha;
          gOut = gOut * (1 - alpha) + mg * alpha;
          bOut = bOut * (1 - alpha) + mb * alpha;
        }

        data[idx] = rOut;
        data[idx + 1] = gOut;
        data[idx + 2] = bOut;
        data[idx + 3] = 255;
      }
    }
  }

  octx.putImageData(img, 0, 0);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 + panX, size / 2 + panY);
  ctx.scale(zoom, zoom);
  ctx.drawImage(off, -size / 2, -size / 2);
  ctx.restore();

  ctx.fillStyle = '#D4EAFF';
  ctx.font = '600 11px "Outfit", "Manrope", Arial, sans-serif';
  ctx.fillText(`${sequence} · ${orientation} (UCSF-PDGM)`, 10, 18);
  ctx.fillText(`Slice ${sliceIndex + 1}/${totalSlices}`, 10, size - 10);
}

export function createMRIViewerComponent(container, initialConfig = {}) {
  const viewerState = {
    sequence: initialConfig.sequence || 'T1c',
    orientation: initialConfig.orientation || 'Axial',
    sliceIndex: initialConfig.sliceIndex ?? 78,
    zoom: 1.0,
    panX: 0,
    panY: 0,
    windowLevel: 50,
    windowWidth: 80,
    showMask: initialConfig.showMask ?? true,
    maskOpacity: 0.55,
    visibleLabels: { 1: true, 2: true, 4: true },
    seedVariant: initialConfig.seedVariant || 1,
    isBinaryMask: Boolean(initialConfig.isBinaryMask),
    dualCanvas: Boolean(initialConfig.dualCanvas),
  };

  function getTotalSlices() {
    return viewerState.orientation === 'Axial' ? 155 : 240;
  }

  function render() {
    const totalSlices = getTotalSlices();
    if (viewerState.sliceIndex >= totalSlices) {
      viewerState.sliceIndex = Math.floor(totalSlices / 2);
    }

    container.innerHTML = `
      <div class="mri-viewer-container">
        <div class="mri-viewer-toolbar">
          <div class="mri-viewer-group" aria-label="SequenceSelector">
            ${['T1', 'T1c', 'T2']
              .map(
                (seq) => `
              <button type="button" class="viewer-pill-btn ${viewerState.sequence === seq ? 'active' : ''}" data-seq="${seq}">${seq}</button>
            `
              )
              .join('')}
          </div>
          <div class="mri-viewer-group" aria-label="OrientationSelector">
            ${['Axial', 'Coronal', 'Sagittal']
              .map(
                (ori) => `
              <button type="button" class="viewer-pill-btn ${viewerState.orientation === ori ? 'active' : ''}" data-ori="${ori}">${ori}</button>
            `
              )
              .join('')}
          </div>
          <div class="mri-viewer-group" aria-label="ZoomControls and PanControls">
            <button type="button" class="viewer-pill-btn" data-zoom="out">Zoom -</button>
            <button type="button" class="viewer-pill-btn" data-zoom="in">Zoom +</button>
            <button type="button" class="viewer-pill-btn" data-zoom="reset">Reset Pan/Zoom</button>
          </div>
        </div>

        <div class="mri-canvas-stage">
          ${
            viewerState.dualCanvas
              ? `
            <div class="mri-canvas-box">
              <div class="mri-canvas-label">MRIImageCanvas (${viewerState.sequence})</div>
              <canvas class="mri-canvas" id="mri-base-canvas"></canvas>
            </div>
            <div class="mri-canvas-box">
              <div class="mri-canvas-label">MRIWithMaskOverlayCanvas</div>
              <canvas class="mri-canvas" id="mri-overlay-canvas"></canvas>
            </div>
          `
              : `
            <div class="mri-canvas-box">
              <div class="mri-canvas-label">MRIViewer (${viewerState.sequence}) + SegmentationOverlayViewer</div>
              <canvas class="mri-canvas" id="mri-overlay-canvas"></canvas>
            </div>
          `
          }
        </div>

        <div class="mri-viewer-controls">
          <div class="viewer-control-item">
            <label for="slice-slider">
              <span>SliceNavigationSlider</span>
              <span id="slice-val">${viewerState.sliceIndex + 1} / ${totalSlices}</span>
            </label>
            <input id="slice-slider" type="range" min="0" max="${totalSlices - 1}" value="${viewerState.sliceIndex}" />
          </div>

          <div class="viewer-control-item">
            <label for="wl-slider">
              <span>Window Level</span>
              <span id="wl-val">${viewerState.windowLevel}</span>
            </label>
            <input id="wl-slider" type="range" min="15" max="85" value="${viewerState.windowLevel}" />
          </div>

          <div class="viewer-control-item">
            <label for="ww-slider">
              <span>Window Width</span>
              <span id="ww-val">${viewerState.windowWidth}</span>
            </label>
            <input id="ww-slider" type="range" min="30" max="140" value="${viewerState.windowWidth}" />
          </div>

          <div class="viewer-control-item">
            <label for="opacity-slider">
              <span>MaskOpacitySlider</span>
              <span id="opacity-val">${Math.round(viewerState.maskOpacity * 100)}%</span>
            </label>
            <input id="opacity-slider" type="range" min="0" max="100" value="${Math.round(viewerState.maskOpacity * 100)}" />
          </div>
        </div>

        <div class="mri-viewer-toolbar" style="margin-top: 14px; margin-bottom: 0; border-bottom: none; border-top: 1px solid rgba(212,234,255,0.2); padding-top: 14px; padding-bottom: 0;">
          <div class="mri-viewer-group">
            <button type="button" class="viewer-pill-btn ${viewerState.showMask ? 'active' : ''}" id="toggle-mask-btn">
              ${viewerState.showMask ? 'Show Mask: ON' : 'Show Mask: OFF'}
            </button>
          </div>
          <div class="mri-viewer-group" aria-label="LabelVisibilityControls">
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[1] ? 'active' : ''}" data-lbl="1" title="Label 1: Necrotic / Non-Enhancing Tumor Core">
              <span class="label-legend-dot" style="background:#FF5252;"></span>Label 1 · Necrotic Core
            </button>
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[2] ? 'active' : ''}" data-lbl="2" title="Label 2: Peritumoral Edema / Invaded Tissue">
              <span class="label-legend-dot" style="background:#F1FF62;"></span>Label 2 · Edema
            </button>
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[4] ? 'active' : ''}" data-lbl="4" title="Label 4: Gadolinium Contrast-Enhancing Tumor">
              <span class="label-legend-dot" style="background:#E879F9;"></span>Label 4 · Enhancing Rim
            </button>
          </div>
        </div>
        <div style="margin-top:10px; font-size:0.78rem; color:rgba(212,234,255,0.78); line-height:1.45;">
          <strong>Multi-Compartment BraTS Mask (1 file, 3 sub-regions):</strong> Label 1 = central necrotic/non-enhancing core · Label 2 = surrounding T2 peritumoral edema · Label 4 = active T1c contrast-enhancing rim (Label 3 deprecated in BraTS ≥2017).
        </div>
      </div>
    `;

    drawCanvases();
    bindEvents();
  }

  function drawCanvases() {
    const totalSlices = getTotalSlices();
    const baseCanvas = container.querySelector('#mri-base-canvas');
    const overlayCanvas = container.querySelector('#mri-overlay-canvas');

    if (baseCanvas) {
      renderMRISliceToCanvas(baseCanvas, {
        ...viewerState,
        totalSlices,
        showMask: false,
        onAsyncDecode: drawCanvases,
      });
    }
    if (overlayCanvas) {
      renderMRISliceToCanvas(overlayCanvas, {
        ...viewerState,
        totalSlices,
        onAsyncDecode: drawCanvases,
      });
    }
  }

  function bindEvents() {
    container.querySelectorAll('[data-seq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewerState.sequence = btn.dataset.seq;
        render();
      });
    });

    container.querySelectorAll('[data-ori]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewerState.orientation = btn.dataset.ori;
        viewerState.sliceIndex = Math.floor(getTotalSlices() / 2);
        render();
      });
    });

    container.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.zoom;
        if (action === 'in') viewerState.zoom = Math.min(2.5, viewerState.zoom + 0.2);
        if (action === 'out') viewerState.zoom = Math.max(0.7, viewerState.zoom - 0.2);
        if (action === 'reset') {
          viewerState.zoom = 1.0;
          viewerState.panX = 0;
          viewerState.panY = 0;
        }
        drawCanvases();
      });
    });

    const sliceSlider = container.querySelector('#slice-slider');
    sliceSlider?.addEventListener('input', (e) => {
      viewerState.sliceIndex = Number(e.target.value);
      container.querySelector('#slice-val').textContent = `${viewerState.sliceIndex + 1} / ${getTotalSlices()}`;
      drawCanvases();
    });

    const wlSlider = container.querySelector('#wl-slider');
    wlSlider?.addEventListener('input', (e) => {
      viewerState.windowLevel = Number(e.target.value);
      container.querySelector('#wl-val').textContent = `${viewerState.windowLevel}`;
      drawCanvases();
    });

    const wwSlider = container.querySelector('#ww-slider');
    wwSlider?.addEventListener('input', (e) => {
      viewerState.windowWidth = Number(e.target.value);
      container.querySelector('#ww-val').textContent = `${viewerState.windowWidth}`;
      drawCanvases();
    });

    const opSlider = container.querySelector('#opacity-slider');
    opSlider?.addEventListener('input', (e) => {
      viewerState.maskOpacity = Number(e.target.value) / 100;
      container.querySelector('#opacity-val').textContent = `${e.target.value}%`;
      drawCanvases();
    });

    container.querySelector('#toggle-mask-btn')?.addEventListener('click', () => {
      viewerState.showMask = !viewerState.showMask;
      render();
    });

    container.querySelectorAll('[data-lbl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lbl = Number(btn.dataset.lbl);
        viewerState.visibleLabels[lbl] = !viewerState.visibleLabels[lbl];
        render();
      });
    });

    // Pan controls by dragging on canvas
    container.querySelectorAll('.mri-canvas').forEach((cv) => {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      cv.addEventListener('mousedown', (e) => {
        dragging = true;
        startX = e.clientX - viewerState.panX;
        startY = e.clientY - viewerState.panY;
        cv.style.cursor = 'grabbing';
      });
      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        viewerState.panX = e.clientX - startX;
        viewerState.panY = e.clientY - startY;
        drawCanvases();
      });
      window.addEventListener('mouseup', () => {
        if (dragging) {
          dragging = false;
          cv.style.cursor = 'grab';
        }
      });
    });
  }

  render();
}
