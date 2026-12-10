// Interactive 2D/3D Multi-Slice Brain MRI & Segmentation Mask Viewer
// Renders T1, T1c, T2 across Axial, Coronal, and Sagittal orientations on dark background (#0D1838 / #000).
// Also supports reading basic NIfTI (.nii / .nii.gz) header dimensions and voxel spacing in browser.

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
  } = options;

  const size = 240;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Offscreen image buffer
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const img = octx.createImageData(size, size);
  const data = img.data;

  // Normalized slice position (-1 to +1 around brain center)
  const zNorm = (sliceIndex / Math.max(1, totalSlices - 1)) * 2 - 1;
  const sliceCoverage = Math.sqrt(Math.max(0.05, 1 - zNorm * zNorm * 0.78));

  // Tumor center shifts slightly by seedVariant
  const tCx = seedVariant === 2 ? -24 : seedVariant === 3 ? 18 : 26;
  const tCy = seedVariant === 2 ? 12 : seedVariant === 3 ? 22 : -18;
  const tCz = seedVariant === 2 ? -0.1 : 0.08;

  const contrastGain = 100 / Math.max(20, windowWidth);
  const levelShift = (50 - windowLevel) * 2.2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      // Map screen coordinates depending on orientation
      let bx = x - 120;
      let by = y - 120;
      let bz = zNorm;

      if (orientation === 'Coronal') {
        bz = (y - 120) / 86;
        by = zNorm * 82;
      } else if (orientation === 'Sagittal') {
        bz = (y - 120) / 86;
        bx = zNorm * 72;
      }

      const rx = 78 * (orientation === 'Axial' ? sliceCoverage : Math.sqrt(Math.max(0.08, 1 - bz * bz * 0.72)));
      const ry = 94 * (orientation === 'Axial' ? sliceCoverage : Math.sqrt(Math.max(0.08, 1 - bz * bz * 0.72)));

      const ell = (bx * bx) / (rx * rx + 1) + (by * by) / (ry * ry + 1);
      let intensity = 0;

      if (ell <= 1.06) {
        // Outer skull ring
        if (ell > 0.94) {
          intensity = sequence === 'T1' ? 145 : sequence === 'T1c' ? 155 : 70;
        } else {
          // Brain parenchyma + gyri texture
          const gyri =
            Math.sin(bx * 0.19 + bz * 3.1) * Math.cos(by * 0.18 - bz * 2.4) * 14 +
            Math.sin((bx + by) * 0.11) * 8;
          const isWhiteMatter = ell < 0.62;
          let baseBrain = 95;
          if (sequence === 'T1') {
            baseBrain = isWhiteMatter ? 146 : 108;
          } else if (sequence === 'T1c') {
            baseBrain = isWhiteMatter ? 144 : 112;
          } else if (sequence === 'T2') {
            baseBrain = isWhiteMatter ? 84 : 134;
          }
          intensity = baseBrain + gyri;

          // Ventricles near center
          const ventDist = ((Math.abs(bx) - 11) ** 2) / 90 + ((by + 6) ** 2) / 340 + (bz * bz) * 1.4;
          if (ventDist < 1.0 && Math.abs(bx) > 2) {
            intensity = sequence === 'T2' ? 228 : 28;
          }
        }
      }

      // Tumor & Segmentation mask computation in 3D space
      const dxT = bx - tCx;
      const dyT = by - tCy;
      const dzT = (bz - tCz) * 70;
      const distTumor = Math.sqrt(dxT * dxT + dyT * dyT + dzT * dzT);

      let maskLabel = 0;
      if (ell < 0.92 && distTumor < 29) {
        const wobble = Math.sin(bx * 0.25) * 2.4 + Math.cos(by * 0.25) * 2.4;
        const r = distTumor + wobble;
        if (r < 9.5) {
          maskLabel = isBinaryMask ? 1 : 1; // Necrotic/core
          intensity = sequence === 'T1' ? 68 : sequence === 'T1c' ? 76 : 195;
        } else if (r < 17.5) {
          maskLabel = isBinaryMask ? 1 : 4; // Enhancing rim
          intensity = sequence === 'T1c' ? 236 : sequence === 'T1' ? 102 : 168;
        } else if (r < 27.5) {
          maskLabel = isBinaryMask ? 1 : 2; // Edema
          intensity = sequence === 'T2' ? 214 : 88;
        }
      }

      // Apply Window/Level
      let gray = clamp((intensity - 128) * contrastGain + 128 + levelShift, 0, 255);
      let rOut = gray;
      let gOut = gray;
      let bOut = gray;

      // Apply Segmentation Mask Overlay
      if (showMask && maskLabel !== 0 && visibleLabels[maskLabel]) {
        let mr = 0;
        let mg = 0;
        let mb = 0;
        if (maskLabel === 1) {
          mr = 255; mg = 92; mb = 92;
        } else if (maskLabel === 2) {
          mr = 241; mg = 255; mb = 98; // Lemon Pie
        } else if (maskLabel === 4) {
          mr = 1; mg = 146; mb = 198; // Dynamic Blue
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

  octx.putImageData(img, 0, 0);

  // Clear & draw transformed canvas
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 + panX, size / 2 + panY);
  ctx.scale(zoom, zoom);
  ctx.drawImage(off, -size / 2, -size / 2);
  ctx.restore();

  // Orientation & sequence overlay tags
  ctx.fillStyle = '#D4EAFF';
  ctx.font = '600 11px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(`${sequence} · ${orientation}`, 10, 18);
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
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[1] ? 'active' : ''}" data-lbl="1">
              <span class="label-legend-dot" style="background:#FF5C5C;"></span>Label 1
            </button>
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[2] ? 'active' : ''}" data-lbl="2">
              <span class="label-legend-dot" style="background:#F1FF62;"></span>Label 2
            </button>
            <button type="button" class="viewer-pill-btn ${viewerState.visibleLabels[4] ? 'active' : ''}" data-lbl="4">
              <span class="label-legend-dot" style="background:#0192C6;"></span>Label 4
            </button>
          </div>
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
      });
    }
    if (overlayCanvas) {
      renderMRISliceToCanvas(overlayCanvas, {
        ...viewerState,
        totalSlices,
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
