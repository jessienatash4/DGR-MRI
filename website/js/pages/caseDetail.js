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
  renderCaseHeader,
  renderStatusBadge,
  showConfirmationDialog,
  escapeHtml,
} from '../components.js';
import { createMRIViewerComponent } from '../mriViewer.js';
import { initNewAnalysisForRevision } from './newAnalysis.js';
import { downloadCaseReport } from './results.js';

export function renderCaseDetailPage(root) {
  const c = getSelectedCase();
  if (!c) {
    root.innerHTML = renderAppShell([{ label: 'Dashboard', route: 'dashboard' }], `<div class="alert">Kasus tidak ditemukan.</div>`);
    bindAppShellEvents(root);
    return;
  }

  const activeTab = state.caseDetailTab || 'OverviewTab';
  const isAdminOrAuditor = hasRole('Administrator', 'Auditor');
  const isAuditor = !hasRole('Radiologist/Doctor');
  const revisions = state.cases.filter((item) => item.caseCode === c.caseCode).sort((a, b) => b.revision - a.revision);

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">Case Detail</h1>
      </div>
      <div class="btn-row" aria-label="CaseActionMenu">
        ${
          !isAuditor
            ? `<button type="button" class="btn btn-secondary" id="detail-new-version-btn">Create New Analysis Version</button>`
            : ''
        }
        ${
          c.analysisStatus === 'QC Required' || c.analysisStatus === 'QC Failed'
            ? `<button type="button" class="btn btn-primary" id="detail-open-qc-btn">Open Review / QC</button>`
            : ''
        }
        ${
          c.analysisStatus === 'Processing'
            ? `<button type="button" class="btn btn-primary" id="detail-open-proc-btn">Open Processing Status</button>`
            : ''
        }
        ${
          c.analysisStatus === 'Completed'
            ? `<button type="button" class="btn btn-primary" id="detail-download-report-btn">Download Case Report</button>`
            : ''
        }
        ${
          !isAuditor && c.analysisStatus !== 'Archived'
            ? `<button type="button" class="btn btn-outline" id="detail-archive-btn">Archive Case</button>`
            : ''
        }
      </div>
    </div>

    ${renderCaseHeader(c)}

    <div class="tab-nav" role="tablist" aria-label="CaseTabNavigation">
      <button type="button" class="tab-btn ${activeTab === 'OverviewTab' ? 'active' : ''}" data-case-tab="OverviewTab">Overview</button>
      <button type="button" class="tab-btn ${activeTab === 'MRIAndMaskTab' ? 'active' : ''}" data-case-tab="MRIAndMaskTab">MRI &amp; Mask</button>
      <button type="button" class="tab-btn ${activeTab === 'QCReportTab' ? 'active' : ''}" data-case-tab="QCReportTab">QC Report</button>
      <button type="button" class="tab-btn ${activeTab === 'PredictionTab' ? 'active' : ''}" data-case-tab="PredictionTab">Prediction</button>
      <button type="button" class="tab-btn ${activeTab === 'RadiologistNotesTab' ? 'active' : ''}" data-case-tab="RadiologistNotesTab">Radiologist Notes</button>
      ${
        isAdminOrAuditor
          ? `<button type="button" class="tab-btn ${activeTab === 'ActivityLogTab' ? 'active' : ''}" data-case-tab="ActivityLogTab">Activity Log</button>`
          : ''
      }
    </div>

    <div id="case-tab-body">
      ${renderTabBody(c, activeTab, revisions, isAuditor, isAdminOrAuditor)}
    </div>
  `;

  root.innerHTML = renderAppShell(
    [
      { label: 'Dashboard', route: 'dashboard' },
      { label: 'Case History', route: 'case-history' },
      { label: c.caseCode },
    ],
    html
  );
  bindAppShellEvents(root);

  if (activeTab === 'MRIAndMaskTab') {
    const mount = root.querySelector('#detail-mri-viewer-mount');
    if (mount) {
      createMRIViewerComponent(mount, {
        dualCanvas: false,
        seedVariant: c.geometry.seedVariant,
        isBinaryMask: c.maskStats.isBinaryWarning,
      });
    }
  }

  root.querySelectorAll('[data-case-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.caseDetailTab = btn.dataset.caseTab;
      renderCaseDetailPage(root);
    });
  });

  root.querySelector('#detail-open-qc-btn')?.addEventListener('click', () => {
    navigate('mri-review', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#detail-open-proc-btn')?.addEventListener('click', () => {
    navigate('processing', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#detail-full-result-btn')?.addEventListener('click', () => {
    navigate('results', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#detail-download-report-btn')?.addEventListener('click', () => {
    downloadCaseReport(c);
  });

  root.querySelector('#detail-new-version-btn')?.addEventListener('click', () => {
    showConfirmationDialog({
      title: 'Create New Analysis Version',
      message: `Membuat revisi analisis baru untuk ${c.caseCode}? Hasil lama tetap tersimpan dan tidak ditimpa.`,
      confirmLabel: 'Lanjutkan ke Upload',
      onConfirm: () => {
        initNewAnalysisForRevision({
          ...c,
          analysisStatus: 'Completed', // force new revision creation in saveOrSubmitCase
        });
        navigate('new-analysis');
      },
    });
  });

  root.querySelector('#detail-archive-btn')?.addEventListener('click', () => {
    showConfirmationDialog({
      title: 'Archive Case',
      message: `Arsipkan ${c.caseCode} (Rev ${c.revision})? Tindakan ini dicatat pada audit log.`,
      confirmLabel: 'Archive',
      onConfirm: () => {
        c.analysisStatus = 'Archived';
        recordAuditEvent({
          category: 'ArchiveEvent',
          caseCode: c.caseCode,
          action: `Kasus Rev ${c.revision} diarsipkan dari Case Detail`,
        });
        addToast(`Kasus ${c.caseCode} diarsipkan.`);
        notify();
      },
    });
  });

  root.querySelector('#save-note-btn')?.addEventListener('click', () => {
    const input = root.querySelector('#add-note-input');
    const text = input?.value.trim();
    if (!text) return;
    c.notes.push({
      id: `note-${Date.now()}`,
      author: state.currentUser.displayName,
      timestamp: state.lastUpdated,
      text,
    });
    recordAuditEvent({
      category: 'ReviewEvent',
      caseCode: c.caseCode,
      action: 'Menambahkan catatan radiolog pada Case Detail',
    });
    addToast('Catatan radiolog disimpan.');
    notify();
  });

  root.querySelectorAll('[data-switch-rev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('case-detail', {
        caseCode: c.caseCode,
        revision: Number(btn.dataset.switchRev),
      });
    });
  });
}

function renderTabBody(c, activeTab, revisions, isAuditor, isAdminOrAuditor) {
  if (activeTab === 'OverviewTab') {
    return `
      <div class="grid-2">
        <section class="card" aria-label="CaseMetadataCard">
          <div class="card-header-row"><h2 style="margin:0;">Case Metadata</h2></div>
          <div class="kv-list">
            <div class="kv-key">Case Code</div><div class="kv-val">${escapeHtml(c.caseCode)}</div>
            <div class="kv-key">Input Revision</div><div class="kv-val">Rev ${c.revision}</div>
            <div class="kv-key">Study Date</div><div class="kv-val">${escapeHtml(c.studyDate || '-')}</div>
            <div class="kv-key">Upload Date</div><div class="kv-val">${escapeHtml(c.uploadDate)}</div>
            <div class="kv-key">Department</div><div class="kv-val">${escapeHtml(c.department)}</div>
            <div class="kv-key">Age / Sex</div><div class="kv-val">${escapeHtml(c.age || '-')} / ${escapeHtml(c.sex || '-')}</div>
            <div class="kv-key">Clinical Notes</div><div class="kv-val">${escapeHtml(c.clinicalNotes || '-')}</div>
          </div>
        </section>

        <section class="card" aria-label="UploadedFilesSummary">
          <div class="card-header-row"><h2 style="margin:0;">Uploaded Files Summary</h2></div>
          <div class="kv-list">
            <div class="kv-key">MRI T1</div><div class="kv-val">${escapeHtml(c.files.T1?.name || '-')} (${escapeHtml(c.files.T1?.sizeMB || '-')} MB)</div>
            <div class="kv-key">MRI T1c</div><div class="kv-val">${escapeHtml(c.files.T1c?.name || '-')} (${escapeHtml(c.files.T1c?.sizeMB || '-')} MB)</div>
            <div class="kv-key">MRI T2</div><div class="kv-val">${escapeHtml(c.files.T2?.name || '-')} (${escapeHtml(c.files.T2?.sizeMB || '-')} MB)</div>
            <div class="kv-key">Segmentation Mask</div><div class="kv-val">${escapeHtml(c.files.mask?.name || '-')} (${escapeHtml(c.files.mask?.sizeMB || '-')} MB)</div>
          </div>
        </section>
      </div>

      <div class="grid-2">
        <section class="card" aria-label="CurrentAnalysisStatus">
          <div class="card-header-row"><h2 style="margin:0;">Current Analysis Status</h2></div>
          <div class="kv-list">
            <div class="kv-key">Analysis Status</div><div class="kv-val">${renderStatusBadge(c.analysisStatus)}</div>
            <div class="kv-key">Review Status</div><div class="kv-val">${renderStatusBadge(c.reviewStatus)}</div>
            <div class="kv-key">Model Version</div><div class="kv-val">${escapeHtml(c.modelVersion)}</div>
            <div class="kv-key">Preprocessing Version</div><div class="kv-val">${escapeHtml(c.preprocessingVersion)}</div>
            <div class="kv-key">Threshold Version</div><div class="kv-val">${escapeHtml(c.thresholdVersion)}</div>
          </div>
        </section>

        <section class="card" aria-label="TimelineCard">
          <div class="card-header-row"><h2 style="margin:0;">Analysis Revisions &amp; Timeline</h2></div>
          ${revisions
            .map(
              (r) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--veiling-waterfalls);">
              <div>
                <strong>Rev ${r.revision}</strong> · ${escapeHtml(r.uploadDate)} · ${escapeHtml(r.modelVersion)}
              </div>
              <div class="btn-row">
                ${renderStatusBadge(r.analysisStatus)}
                ${
                  r.revision !== c.revision
                    ? `<button type="button" class="btn btn-outline btn-sm" data-switch-rev="${r.revision}">Buka</button>`
                    : `<span class="badge badge-active-lemon">Current</span>`
                }
              </div>
            </div>
          `
            )
            .join('')}
        </section>
      </div>
    `;
  }

  if (activeTab === 'MRIAndMaskTab') {
    return `
      <section class="card" aria-label="MRIAndMaskTabContent">
        <div class="card-header-row">
          <h2 style="margin:0;">Sequence File List &amp; Viewer</h2>
          <span class="badge badge-neutral">Mask berasal dari radiolog, bukan segmentasi otomatis DGR-MRI</span>
        </div>
        <div class="grid-4" style="margin-bottom:18px;">
          <div class="card-veiling" style="margin:0; padding:12px;"><strong>T1:</strong> ${escapeHtml(c.files.T1?.name || '-')}</div>
          <div class="card-veiling" style="margin:0; padding:12px;"><strong>T1c:</strong> ${escapeHtml(c.files.T1c?.name || '-')}</div>
          <div class="card-veiling" style="margin:0; padding:12px;"><strong>T2:</strong> ${escapeHtml(c.files.T2?.name || '-')}</div>
          <div class="card-veiling" style="margin:0; padding:12px;"><strong>Mask:</strong> ${escapeHtml(c.files.mask?.name || '-')}</div>
        </div>
        <div id="detail-mri-viewer-mount"></div>
      </section>
    `;
  }

  if (activeTab === 'QCReportTab') {
    const total = Math.max(1, c.maskStats.totalVoxels);
    return `
      <div class="grid-2">
        <section class="card">
          <div class="card-header-row"><h2 style="margin:0;">QC Checklist Result</h2></div>
          ${Object.entries(c.qc.checklist)
            .map(
              ([k, val]) => `
            <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--veiling-waterfalls);">
              <span>${escapeHtml(k)}</span>
              <strong>${val ? 'Pass' : 'Fail / Pending'}</strong>
            </div>
          `
            )
            .join('')}
          ${c.qc.rejectionReason ? `<div class="alert alert-danger" style="margin-top:14px;">${escapeHtml(c.qc.rejectionReason)}</div>` : ''}
        </section>

        <section class="card">
          <div class="card-header-row"><h2 style="margin:0;">Geometry &amp; QC Reviewer</h2></div>
          <div class="kv-list" style="margin-bottom:16px;">
            <div class="kv-key">Dimensions</div><div class="kv-val">${escapeHtml(c.geometry.dimensions)}</div>
            <div class="kv-key">Voxel Spacing</div><div class="kv-val">${escapeHtml(c.geometry.voxelSpacing)}</div>
            <div class="kv-key">Orientation / Affine</div><div class="kv-val">${escapeHtml(c.geometry.orientation)} · ${escapeHtml(c.geometry.affineSummary)}</div>
            <div class="kv-key">QC Reviewer</div><div class="kv-val">${escapeHtml(c.qc.reviewer || '-')}</div>
            <div class="kv-key">QC Timestamp</div><div class="kv-val">${escapeHtml(c.qc.timestamp || '-')}</div>
            <div class="kv-key">QC Rule Version</div><div class="kv-val">${escapeHtml(c.qc.ruleVersion)}</div>
          </div>

          <h3 style="margin-bottom:8px;">Mask Label Summary</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Label</th><th>Voxels</th><th>Proportion</th></tr></thead>
              <tbody>
                ${[1, 2, 4]
                  .map(
                    (lbl) => `
                  <tr>
                    <td>Label ${lbl}</td>
                    <td>${(c.maskStats.counts[lbl] || 0).toLocaleString()}</td>
                    <td>${((c.maskStats.counts[lbl] || 0) / total).toFixed(4)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }

  if (activeTab === 'PredictionTab') {
    if (!c.result) {
      return `<div class="alert">Prediksi belum tersedia karena analisis berstatus <strong>${escapeHtml(c.analysisStatus)}</strong>.</div>`;
    }
    return `
      <section class="card" aria-label="PredictionTabContent">
        <div class="card-header-row">
          <h2 style="margin:0;">Binary Prediction Summary</h2>
          <button type="button" class="btn btn-primary btn-sm" id="detail-full-result-btn">Open Full Result Page</button>
        </div>
        <div class="kv-list">
          <div class="kv-key">Predicted Class</div>
          <div class="kv-val"><strong>${escapeHtml(c.result.predictedClass)}</strong> (${escapeHtml(c.result.predictedClassDetail)})</div>

          <div class="kv-key">Model &amp; Threshold Version</div>
          <div class="kv-val">${escapeHtml(c.modelVersion)} · ${escapeHtml(c.result.appliedThreshold)}</div>

          <div class="kv-key">Preprocessing Version</div>
          <div class="kv-val">${escapeHtml(c.preprocessingVersion)}</div>

          <div class="kv-key">Feature Schema Version</div>
          <div class="kv-val">${escapeHtml(c.featurePipelineVersion)}</div>

          <div class="kv-key">Inference Timestamp</div>
          <div class="kv-val">${escapeHtml(c.result.inferenceTimestamp)}</div>
        </div>
      </section>
    `;
  }

  if (activeTab === 'RadiologistNotesTab') {
    return `
      <section class="card" aria-label="RadiologistNotesTabContent">
        <div class="card-header-row"><h2 style="margin:0;">Radiologist Notes</h2></div>
        <div style="margin-bottom:20px;">
          ${
            c.notes.length === 0
              ? `<div class="alert">Belum ada catatan radiolog untuk kasus ini.</div>`
              : c.notes
                  .map(
                    (n) => `
                <div class="card-veiling" style="margin-bottom:12px; padding:14px 18px;">
                  <div style="font-weight:600; font-size:0.92rem; margin-bottom:4px;">${escapeHtml(n.author)} · ${escapeHtml(n.timestamp)}</div>
                  <div>${escapeHtml(n.text)}</div>
                </div>
              `
                  )
                  .join('')
          }
        </div>
        ${
          !isAuditor
            ? `
          <div class="form-group">
            <label class="form-label" for="add-note-input">Add Note</label>
            <textarea id="add-note-input" class="form-textarea" placeholder="Tambahkan catatan radiolog (tidak mengubah output model)"></textarea>
          </div>
          <button type="button" class="btn btn-primary" id="save-note-btn">Save Note</button>
        `
            : ''
        }
      </section>
    `;
  }

  if (activeTab === 'ActivityLogTab' && isAdminOrAuditor) {
    const events = state.auditLog.filter((e) => e.caseCode === c.caseCode);
    return `
      <section class="card" aria-label="ActivityLogTabContent">
        <div class="card-header-row"><h2 style="margin:0;">Case Activity Log</h2></div>
        ${
          events.length === 0
            ? `<div class="alert">Belum ada aktivitas tercatat untuk kasus ini.</div>`
            : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Timestamp</th><th>Event Type</th><th>User</th><th>Role</th><th>Action</th></tr></thead>
              <tbody>
                ${events
                  .map(
                    (ev) => `
                  <tr>
                    <td>${escapeHtml(ev.timestamp)}</td>
                    <td><code>${escapeHtml(ev.category)}</code></td>
                    <td>${escapeHtml(ev.user)}</td>
                    <td>${escapeHtml(ev.role)}</td>
                    <td>${escapeHtml(ev.action)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
        }
      </section>
    `;
  }

  return '';
}
