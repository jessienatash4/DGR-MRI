import {
  state,
  navigate,
  getSelectedCase,
  recordAuditEvent,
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

export function renderResultsPage(root) {
  const c = getSelectedCase();
  if (!c || !c.result) {
    root.innerHTML = renderAppShell(
      [{ label: 'Dashboard', route: 'dashboard' }, { label: 'Results' }],
      `<div class="alert alert-warning">Hasil prediksi belum tersedia karena kasus belum selesai diproses.</div>
       <button type="button" class="btn btn-outline" id="res-back-btn">Back to Case History</button>`
    );
    bindAppShellEvents(root);
    root.querySelector('#res-back-btn')?.addEventListener('click', () => navigate('case-history'));
    return;
  }

  const isGrade4 = c.result.predictedClass === 'Grade 4';
  const isAuditor = !hasRole('Radiologist/Doctor');

  const html = `
    <div class="page-header no-print">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">Results / Model Prediction</h1>
        <span class="badge badge-info">${escapeHtml(c.caseCode)} (Rev ${c.revision})</span>
        ${renderStatusBadge(c.analysisStatus)}
        ${renderStatusBadge(c.reviewStatus)}
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="download-report-btn">Download Report</button>
        <button type="button" class="btn btn-secondary" id="print-report-btn">Print Report</button>
        <button type="button" class="btn btn-outline" id="open-detail-btn">Open Case Detail</button>
        <button type="button" class="btn btn-outline" id="back-history-btn">Back to Case History</button>
      </div>
    </div>

    <section class="card-veiling" aria-label="ResultHeader and PredictionSummaryCard">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:18px; align-items:flex-start;">
        <div>
          <div style="font-size:0.9rem; color:var(--fright-night); font-weight:600;">Predicted Class (Binary Classification)</div>
          <div style="font-family:var(--font-heading); font-size:1.85rem; font-weight:700; margin:6px 0;">
            ${escapeHtml(c.result.predictedClass)}
            <span style="font-size:1.1rem; font-weight:600;">(${escapeHtml(c.result.predictedClassDetail)})</span>
          </div>
          <div>
            ${
              isGrade4
                ? `<span class="badge badge-warning">Grade 4 — WHO CNS Grade 4 (kelas positif pada evaluasi repository)</span>`
                : `<span class="badge badge-success">Lower grade — WHO CNS Grade 2–3</span>`
            }
          </div>
        </div>

        <div class="card" style="margin:0; padding:16px 20px; min-width:260px;">
          <div style="font-weight:600; margin-bottom:6px;">Calibrated Score Panel</div>
          ${
            c.result.scoreValidatedForDisplay
              ? `
            <div style="font-size:1.35rem; font-weight:700; font-family:var(--font-heading);">${c.result.modelScore.toFixed(2)}</div>
            <div style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">Youden Calibrated Threshold: ${escapeHtml(c.result.appliedThreshold)}</div>
            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:4px;">Logistic-recalibrated OOF score (not standalone diagnostic certainty).</div>
          `
              : `<div style="font-size:0.9rem;">Raw score hidden until calibration pipeline is approved.</div>`
          }
        </div>
      </div>

      <div class="alert" style="margin-top:16px; margin-bottom:0; background:var(--surface-white);">
        <strong>Output Scope Notice:</strong> Target prediksi adalah klasifikasi biner Lower grade (WHO CNS Grade 2–3) versus Grade 4 (WHO CNS Grade 4). Model tidak memisahkan Grade 2, Grade 3, dan Grade 4 secara terpisah.
      </div>
    </section>

    <div class="grid-asymmetric">
      <div>
        <section class="card" aria-label="ImagingReviewPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Imaging Review</h2>
            <span class="badge badge-neutral">Overlay mask berasal dari unggahan radiolog, bukan segmentasi otomatis DGR-MRI</span>
          </div>
          <div id="results-mri-viewer-mount"></div>
        </section>

        <section class="card" aria-label="ClinicalDisclaimerPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Clinical Disclaimer &amp; Model Limitations</h2>
          </div>
          <ul style="padding-left:20px; margin:0;">
            <li style="margin-bottom:8px;">
              <strong>Binary Classification Limitation:</strong> Repository mendefinisikan tugas sebagai klasifikasi biner lower grade (WHO CNS Grade 2–3) versus Grade 4, bukan Grade 2/3/4 secara terpisah.
            </li>
            <li style="margin-bottom:8px;">
              <strong>Not a Standalone Diagnosis Notice:</strong> Hasil DGR-MRI adalah dukungan keputusan/hasil model, bukan diagnosis definitif.
            </li>
            <li style="margin-bottom:8px;">
              <strong>Pathology &amp; Molecular Correlation Notice:</strong> Hasil tidak menggantikan pemeriksaan histopatologi, pemeriksaan molekuler, maupun penilaian klinis multidisiplin.
            </li>
            <li>
              <strong>External Validation Status:</strong> Model belum memiliki validasi eksternal yang dilaporkan pada README repository; nilai cross-validation adalah performa tingkat kohort, bukan jaminan akurasi untuk pasien individual.
            </li>
          </ul>
        </section>
      </div>

      <aside>
        <section class="card" aria-label="InputAndQCSummary">
          <div class="card-header-row">
            <h2 style="margin:0;">Input &amp; QC Summary</h2>
          </div>
          <div class="kv-list">
            <div class="kv-key">Sequence Completeness</div>
            <div class="kv-val">T1, T1c, T2 lengkap</div>

            <div class="kv-key">Mask Label Summary</div>
            <div class="kv-val">Labels: ${escapeHtml(c.maskStats.uniqueLabels.join(', '))} (${c.maskStats.totalVoxels.toLocaleString()} voxels)</div>

            <div class="kv-key">Geometry QC Status</div>
            <div class="kv-val">${escapeHtml(c.geometry.dimensions)} · ${escapeHtml(c.geometry.voxelSpacing)}</div>

            <div class="kv-key">QC Reviewer &amp; Time</div>
            <div class="kv-val">${escapeHtml(c.qc.reviewer || '-')} (${escapeHtml(c.qc.timestamp || '-')})</div>
          </div>
        </section>

        <section class="card" aria-label="TechnicalResultPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Technical Result</h2>
          </div>
          <div class="kv-list">
            <div class="kv-key">Model Name &amp; Version</div>
            <div class="kv-val">${escapeHtml(c.modelVersion)}</div>

            <div class="kv-key">Preprocessing Version</div>
            <div class="kv-val">${escapeHtml(c.preprocessingVersion)}</div>

            <div class="kv-key">Feature Pipeline Version</div>
            <div class="kv-val">${escapeHtml(c.featurePipelineVersion)}</div>

            <div class="kv-key">Threshold Version</div>
            <div class="kv-val">${escapeHtml(c.thresholdVersion)}</div>

            <div class="kv-key">Inference Timestamp</div>
            <div class="kv-val">${escapeHtml(c.result.inferenceTimestamp)}</div>
          </div>
        </section>

        <section class="card" aria-label="ClinicalReviewPanel">
          <div class="card-header-row">
            <h2 style="margin:0;">Clinical Review</h2>
            ${renderStatusBadge(c.reviewStatus)}
          </div>

          <div class="form-group">
            <label class="form-label" for="review-notes-input">Review Notes</label>
            <textarea id="review-notes-input" class="form-textarea" ${isAuditor ? 'readonly' : ''} placeholder="Tambahkan catatan radiolog (tidak mengubah prediksi model)">${escapeHtml(c.notes[c.notes.length - 1]?.text || '')}</textarea>
          </div>

          <div class="btn-row" style="flex-direction:column; align-items:stretch;">
            <button type="button" class="btn btn-primary" id="mark-reviewed-btn" ${isAuditor ? 'disabled' : ''}>Mark as Reviewed</button>
            <button type="button" class="btn btn-outline" id="needs-further-review-btn" ${isAuditor ? 'disabled' : ''}>Requires Follow-up</button>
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
      { label: 'Results' },
    ],
    html
  );
  bindAppShellEvents(root);

  const viewerMount = root.querySelector('#results-mri-viewer-mount');
  if (viewerMount) {
    createMRIViewerComponent(viewerMount, {
      dualCanvas: false,
      seedVariant: c.geometry.seedVariant,
      isBinaryMask: c.maskStats.isBinaryWarning,
    });
  }

  root.querySelector('#mark-reviewed-btn')?.addEventListener('click', () => {
    const noteText = root.querySelector('#review-notes-input').value.trim();
    c.reviewStatus = 'Reviewed';
    if (noteText) {
      c.notes.push({
        id: `note-${Date.now()}`,
        author: state.currentUser.displayName,
        timestamp: state.lastUpdated,
        text: noteText,
      });
    }
    recordAuditEvent({
      category: 'ReviewEvent',
      caseCode: c.caseCode,
      action: 'Status review diubah menjadi Reviewed',
    });
    addToast(`Kasus ${c.caseCode} ditandai Reviewed.`);
    notify();
  });

  root.querySelector('#needs-further-review-btn')?.addEventListener('click', () => {
    const noteText = root.querySelector('#review-notes-input').value.trim();
    c.reviewStatus = 'Requires Follow-up';
    if (noteText) {
      c.notes.push({
        id: `note-${Date.now()}`,
        author: state.currentUser.displayName,
        timestamp: state.lastUpdated,
        text: noteText,
      });
    }
    recordAuditEvent({
      category: 'ReviewEvent',
      caseCode: c.caseCode,
      action: 'Status review diubah menjadi Requires Follow-up',
    });
    addToast(`Kasus ${c.caseCode} ditandai Requires Follow-up.`);
    notify();
  });

  root.querySelector('#download-report-btn')?.addEventListener('click', () => {
    downloadCaseReport(c);
  });

  root.querySelector('#print-report-btn')?.addEventListener('click', () => {
    recordAuditEvent({
      category: 'ResultEvent',
      caseCode: c.caseCode,
      action: 'Mencetak laporan hasil (PrintReportButton)',
    });
    window.print();
  });

  root.querySelector('#open-detail-btn')?.addEventListener('click', () => {
    navigate('case-detail', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#back-history-btn')?.addEventListener('click', () => {
    navigate('case-history');
  });
}

export function downloadCaseReport(c) {
  const reportText = [
    'DGR-MRI — LAPORAN DUKUNGAN KEPUTUSAN',
    '====================================',
    `Case Code: ${c.caseCode} (Rev ${c.revision})`,
    `Study Date: ${c.studyDate}`,
    `Analysis Date/Time: ${c.result?.inferenceTimestamp || '-'}`,
    '',
    '1. INPUT & RINGKASAN QC',
    `- Sekuens MRI: T1 (${c.files.T1?.name}), T1c (${c.files.T1c?.name}), T2 (${c.files.T2?.name})`,
    `- Segmentation Mask: ${c.files.mask?.name} (Labels: ${c.maskStats.uniqueLabels.join(', ')})`,
    `- Dimensi & Spacing: ${c.geometry.dimensions} | ${c.geometry.voxelSpacing}`,
    `- QC Reviewer: ${c.qc.reviewer} (${c.qc.timestamp}) [${c.qc.ruleVersion}]`,
    '',
    '2. HASIL KLASIFIKASI BINER',
    `- Predicted Class: ${c.result?.predictedClass || '-'} (${c.result?.predictedClassDetail || '-'})`,
    `- Model Score: ${c.result?.modelScore !== undefined ? c.result.modelScore.toFixed(2) : '-'} (Threshold: ${c.result?.appliedThreshold || '-'})`,
    `- Model Version: ${c.modelVersion}`,
    `- Preprocessing Version: ${c.preprocessingVersion}`,
    `- Feature Pipeline Version: ${c.featurePipelineVersion}`,
    '',
    '3. REVIEW & CATATAN RADIOLOG',
    `- Review Status: ${c.reviewStatus}`,
    ...(c.notes.length > 0 ? c.notes.map((n) => `- [${n.timestamp}] ${n.author}: ${n.text}`) : ['- Tidak ada catatan tambahan.']),
    '',
    '4. BATASAN MODEL & DISCLAIMER',
    '- Klasifikasi biner membedakan Lower grade (WHO CNS Grade 2–3) dan Grade 4 (WHO CNS Grade 4), bukan Grade 2/3/4 secara terpisah.',
    '- Model score bukan probabilitas diagnosis atau kepastian diagnosis.',
    '- Mask berasal dari pengguna/radiolog, bukan segmentasi otomatis oleh DGR-MRI.',
    '- Model belum memiliki validasi eksternal yang dilaporkan pada README repository.',
    '- Hasil DGR-MRI bukan diagnosis definitif dan tidak menggantikan pemeriksaan histopatologi maupun molekuler.',
    '',
    `Dibuat oleh: ${state.currentUser?.displayName || '-'} pada ${new Date().toISOString()}`,
  ].join('\n');

  const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${c.caseCode}_Rev${c.revision}_DGR_MRI_Report.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  recordAuditEvent({
    category: 'ResultEvent',
    caseCode: c.caseCode,
    action: 'Mengunduh laporan kasus (DownloadReportButton)',
  });
  addToast(`Laporan ${c.caseCode} diunduh.`);
}
