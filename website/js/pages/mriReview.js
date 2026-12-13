import {
  navigate,
  getSelectedCase,
  confirmCaseQC,
  rejectCaseQC,
  addToast,
  notify,
  hasRole,
} from '../state.js';
import {
  renderAppShell,
  bindAppShellEvents,
  renderStatusBadge,
  escapeHtml,
} from '../components.js';
import { createMRIViewerComponent } from '../mriViewer.js';
import { initNewAnalysisForRevision } from './newAnalysis.js';

export function renderMRIReviewPage(root) {
  const c = getSelectedCase();
  if (!c) {
    root.innerHTML = renderAppShell([{ label: 'Dashboard', route: 'dashboard' }], `<div class="alert">Kasus tidak ditemukan.</div>`);
    bindAppShellEvents(root);
    return;
  }

  const totalVoxels = Math.max(1, c.maskStats.totalVoxels);
  const isEmptyMask = c.maskStats.totalVoxels === 0;
  const hasCriticalQCError =
    isEmptyMask ||
    c.maskStats.isBinaryWarning ||
    (c.maskStats.unknownLabels && c.maskStats.unknownLabels.length > 0) ||
    !c.qc.checklist.SameVolumeGeometry;

  c.qc.checklist.ExpectedMaskLabelsPresent = !c.maskStats.isBinaryWarning && !isEmptyMask;
  c.qc.checklist.NoCriticalQCError = !hasCriticalQCError;

  const allChecklistChecked = Object.values(c.qc.checklist).every(Boolean);
  const canEditQC = hasRole('Radiologist/Doctor');
  const canConfirmQC = allChecklistChecked && !hasCriticalQCError && canEditQC;

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">MRI &amp; Mask Review / QC</h1>
        <span class="badge badge-info">${escapeHtml(c.caseCode)} (Rev ${c.revision})</span>
        ${renderStatusBadge(c.analysisStatus)}
      </div>
      <button type="button" class="btn btn-outline" id="qc-back-upload-btn">Back to Upload</button>
    </div>

    <div class="stepper" aria-label="ReviewStepper">
      <div class="stepper-item done"><span class="stepper-num">1</span><span>Upload Volume &amp; Mask</span></div>
      <div class="stepper-item active"><span class="stepper-num">2</span><span>MRI &amp; Mask Review / QC</span></div>
      <div class="stepper-item"><span class="stepper-num">3</span><span>Processing</span></div>
    </div>

    ${
      c.qc.rejectionReason
        ? `
      <div class="alert alert-danger">
        <strong>QC Rejected:</strong> ${escapeHtml(c.qc.rejectionReason)}
      </div>
    `
        : ''
    }

    ${
      c.maskStats.isBinaryWarning
        ? `
      <div class="alert alert-danger">
        <strong>Critical QC Failure — Label Mask Biner (0/1):</strong>
        Pipeline repository memakai label <code>1</code>, <code>2</code>, dan <code>4</code> (<code>lbl__frac_*</code>). Jangan mengubah mask <code>0/1</code> menjadi <code>0/1/2/4</code> secara otomatis. Ganti berkas mask dengan labelmap yang sesuai sebelum melanjutkan.
      </div>
    `
        : ''
    }

    <div class="grid-asymmetric">
      <div>
        <section class="card" aria-label="MRIViewerPanel and SegmentationOverlayPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">MRI Viewer &amp; Segmentation Overlay</h2>
            <span class="badge badge-neutral">Mask berasal dari radiolog (bukan segmentasi otomatis DGR-MRI)</span>
          </div>
          <div id="qc-mri-viewer-mount"></div>
        </section>

        <section class="card" aria-label="MaskQCPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Mask QC Panel</h2>
            <span class="badge badge-info">${escapeHtml(c.qc.ruleVersion)}</span>
          </div>

          ${
            isEmptyMask
              ? `<div class="alert alert-danger">EmptyMaskWarning: Mask kosong (0 voxel).</div>`
              : ''
          }

          <div class="kv-list" style="margin-bottom:16px;">
            <div class="kv-key">Unique Label Values</div>
            <div class="kv-val"><code>${escapeHtml(c.maskStats.uniqueLabels.join(', '))}</code></div>

            <div class="kv-key">Total Tumor Voxel Count</div>
            <div class="kv-val">${c.maskStats.totalVoxels.toLocaleString()} voxels</div>

            <div class="kv-key">Mask Coverage Summary</div>
            <div class="kv-val">${escapeHtml(c.maskStats.coveragePct)} dari volume</div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Label Value</th>
                  <th>Voxel Count</th>
                  <th>Proportion (<code>lbl__frac_*</code>)</th>
                </tr>
              </thead>
              <tbody>
                ${[1, 2, 4]
                  .map((lbl) => {
                    const cnt = c.maskStats.counts[lbl] || 0;
                    const frac = (cnt / totalVoxels).toFixed(4);
                    return `
                    <tr>
                      <td><code>Label ${lbl}</code></td>
                      <td>${cnt.toLocaleString()}</td>
                      <td>${frac}</td>
                    </tr>
                  `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
          <p class="form-hint" style="margin-top:10px;">
            Catatan: Arti semantik label 1, 2, dan 4 disebut belum dikonfirmasi pada README repository.
          </p>
        </section>
      </div>

      <aside>
        <section class="card" aria-label="TechnicalMetadataPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Technical Metadata</h2>
          </div>
          <div class="kv-list">
            <div class="kv-key">Sequences</div>
            <div class="kv-val">T1, T1c, T2</div>

            <div class="kv-key">Volume Dimensions</div>
            <div class="kv-val">${escapeHtml(c.geometry.dimensions)}</div>

            <div class="kv-key">Voxel Spacing</div>
            <div class="kv-val">${escapeHtml(c.geometry.voxelSpacing)}</div>

            <div class="kv-key">Orientation / Affine</div>
            <div class="kv-val">${escapeHtml(c.geometry.orientation)} · ${escapeHtml(c.geometry.affineSummary)}</div>

            <div class="kv-key">Origin Summary</div>
            <div class="kv-val">${escapeHtml(c.geometry.origin)}</div>

            <div class="kv-key">File Integrity Status</div>
            <div class="kv-val">${escapeHtml(c.geometry.fileIntegrity)}</div>
          </div>
          <div class="alert alert-warning" style="margin-top:14px; margin-bottom:0; font-size:0.9rem;">
            <code>config.py</code> menetapkan <code>SPACING = (1.0, 1.0, 1.0)</code> sebagai asumsi yang belum terverifikasi. Website tidak boleh diam-diam mengganti spacing atau melakukan resampling tanpa pipeline tervalidasi.
          </div>
        </section>

        <section class="card-veiling" aria-label="QCChecklist">
          <h2 style="margin-bottom:14px;">QC Checklist</h2>

          ${renderChecklistRow('AllSequencesReadable', 'All sequences (T1, T1c, T2) readable as 3D volume', c.qc.checklist.AllSequencesReadable)}
          ${renderChecklistRow('SequenceIdentityConfirmed', 'Sequence identity (T1, T1c, T2) confirmed', c.qc.checklist.SequenceIdentityConfirmed)}
          ${renderChecklistRow('SameVolumeGeometry', 'Same volume geometry (dimensions, affine, origin, spacing)', c.qc.checklist.SameVolumeGeometry)}
          ${renderChecklistRow('MaskAlignedWithMRI', 'Mask aligned with MRI visually in overlay viewer', c.qc.checklist.MaskAlignedWithMRI)}
          ${renderChecklistRow('ExpectedMaskLabelsPresent', 'Expected mask labels (1, 2, 4) present', c.qc.checklist.ExpectedMaskLabelsPresent, true)}
          ${renderChecklistRow('NoCriticalQCError', 'No critical QC error', c.qc.checklist.NoCriticalQCError, true)}

          <div class="btn-row" style="flex-direction:column; align-items:stretch; margin-top:20px;">
            <button type="button" class="btn btn-primary" id="confirm-qc-btn" ${canConfirmQC ? '' : 'disabled'}>
              Confirm QC &amp; Run Analysis
            </button>
            <button type="button" class="btn btn-danger" id="reject-qc-btn" ${!canEditQC ? 'disabled' : ''}>
              Reject &amp; Add Reason
            </button>
            <button type="button" class="btn btn-outline" id="replace-file-btn" ${!canEditQC ? 'disabled' : ''}>
              Replace File / Return to Upload
            </button>
          </div>
        </section>
      </aside>
    </div>
  `;

  root.innerHTML = renderAppShell(
    [
      { label: 'Dashboard', route: 'dashboard' },
      { label: 'Case History', route: 'case-history' },
      { label: c.caseCode, route: 'case-detail' },
      { label: 'MRI & Mask Review / QC' },
    ],
    html
  );
  bindAppShellEvents(root);

  const viewerMount = root.querySelector('#qc-mri-viewer-mount');
  if (viewerMount) {
    createMRIViewerComponent(viewerMount, {
      dualCanvas: true,
      seedVariant: c.geometry.seedVariant,
      isBinaryMask: c.maskStats.isBinaryWarning,
    });
  }

  root.querySelectorAll('[data-qc-chk]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      c.qc.checklist[chk.dataset.qcChk] = e.target.checked;
      notify();
    });
  });

  function goToUpload() {
    initNewAnalysisForRevision(c);
    navigate('new-analysis');
  }

  root.querySelector('#qc-back-upload-btn')?.addEventListener('click', goToUpload);
  root.querySelector('#replace-file-btn')?.addEventListener('click', goToUpload);

  root.querySelector('#confirm-qc-btn')?.addEventListener('click', () => {
    confirmCaseQC(c);
    addToast(`QC dikonfirmasi untuk ${c.caseCode}. Pipeline dimulai.`);
    navigate('processing', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#reject-qc-btn')?.addEventListener('click', () => {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-dialog">
          <h3>Reject &amp; Add Reason</h3>
          <p>Kasus akan berstatus <strong>QC Failed</strong> dan memerlukan perbaikan berkas sebelum diproses.</p>
          <div class="form-group">
            <label class="form-label" for="qc-reject-reason-input">Alasan Penolakan QC *</label>
            <textarea id="qc-reject-reason-input" class="form-textarea" placeholder="Jelaskan masalah geometri, sekuens, atau label mask">${escapeHtml(c.qc.rejectionReason)}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline" id="cancel-reject">Batal</button>
            <button type="button" class="btn btn-danger" id="submit-reject">Simpan QC Failed</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#cancel-reject').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
    modalRoot.querySelector('#submit-reject').addEventListener('click', () => {
      const reason = modalRoot.querySelector('#qc-reject-reason-input').value.trim();
      if (!reason) {
        alert('Alasan penolakan QC wajib diisi.');
        return;
      }
      modalRoot.innerHTML = '';
      rejectCaseQC(c, reason);
      addToast(`Kasus ${c.caseCode} ditandai QC Failed.`);
    });
  });
}

function renderChecklistRow(key, label, checked, readOnly = false) {
  return `
    <label class="checkbox-row" style="background:var(--surface-white); padding:10px 12px; border-radius:6px; border:1px solid var(--border-subtle); margin:0 0 10px 0;">
      <input type="checkbox" data-qc-chk="${key}" ${checked ? 'checked' : ''} ${readOnly ? 'disabled' : ''} />
      <span style="font-size:0.94rem;">${escapeHtml(label)}</span>
    </label>
  `;
}
