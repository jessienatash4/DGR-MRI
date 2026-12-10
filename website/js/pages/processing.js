import { PIPELINE_STEPS } from '../data.js';
import {
  navigate,
  getSelectedCase,
  advanceProcessingNow,
  confirmCaseQC,
  startPipelineSimulation,
  addToast,
} from '../state.js';
import {
  renderAppShell,
  bindAppShellEvents,
  renderStatusBadge,
  escapeHtml,
} from '../components.js';

export function renderProcessingPage(root) {
  const c = getSelectedCase();
  if (!c) {
    root.innerHTML = renderAppShell([{ label: 'Dashboard', route: 'dashboard' }], `<div class="alert">Kasus tidak ditemukan.</div>`);
    bindAppShellEvents(root);
    return;
  }

  // Ensure running timer resumes if case is still Processing
  if (c.analysisStatus === 'Processing' && c.pipeline) {
    startPipelineSimulation(c);
  }

  const steps = c.pipeline?.steps || PIPELINE_STEPS.map((s) => ({ ...s, status: 'Waiting', startedAt: '', message: '' }));
  const completedCount = steps.filter((s) => s.status === 'Completed').length;
  const activeStep = steps.find((s) => s.status === 'Running' || s.status === 'Failed' || s.status === 'Warning') || steps[steps.length - 1];
  const isCompleted = c.analysisStatus === 'Completed';
  const isFailed = c.analysisStatus === 'Failed';

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">Processing / Analysis Status</h1>
        <span class="badge badge-info">${escapeHtml(c.caseCode)} (Rev ${c.revision})</span>
        ${renderStatusBadge(c.analysisStatus)}
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-outline" id="proc-refresh-btn">Refresh Status</button>
        <button type="button" class="btn btn-outline" id="proc-dashboard-btn">Return to Dashboard</button>
        <button type="button" class="btn btn-primary" id="proc-open-result-btn" ${isCompleted ? '' : 'disabled'}>Open Result</button>
      </div>
    </div>

    <div class="grid-asymmetric">
      <div>
        <section class="card" aria-label="PipelineTimeline">
          <div class="card-header-row">
            <h2 style="margin:0;">Pipeline Timeline</h2>
            <span class="badge badge-info">Tahap selesai: ${completedCount} / ${steps.length}</span>
          </div>

          <div style="margin-bottom:18px;" aria-label="ProgressIndicator">
            <div style="display:flex; justify-content:space-between; font-size:0.9rem; margin-bottom:6px;">
              <span>Progres tahapan pipeline</span>
              <span>${completedCount} dari ${steps.length} tahap</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${Math.round((completedCount / steps.length) * 100)}%;"></div>
            </div>
          </div>

          <div class="pipeline-list">
            ${steps
              .map(
                (st, idx) => `
              <div class="pipeline-step ${st.status === 'Running' ? 'active-step' : ''}">
                <div>
                  <div style="font-weight:600;">${idx + 1}. ${escapeHtml(st.title)}</div>
                  <div style="font-size:0.9rem; color:var(--text-muted);">${escapeHtml(st.description)}</div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  ${renderStatusBadge(st.status)}
                  ${st.startedAt ? `<div style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">${escapeHtml(st.startedAt)}</div>` : ''}
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="card" aria-label="ProcessingLogPreview">
          <div class="card-header-row">
            <h2 style="margin:0;">Processing Log Preview</h2>
            <span class="badge badge-neutral">Technical summary · No PHI/Secrets</span>
          </div>
          <div class="log-preview">${escapeHtml((c.pipeline?.logs || ['Menunggu eksekusi pipeline.']).join('\n'))}</div>
        </section>
      </div>

      <aside>
        <section class="card" aria-label="ProcessingSummaryCard">
          <div class="card-header-row">
            <h2 style="margin:0;">Processing Summary</h2>
          </div>
          <div class="kv-list">
            <div class="kv-key">Submitted Files</div>
            <div class="kv-val">
              <div>${escapeHtml(c.files.T1?.name || '-')}</div>
              <div>${escapeHtml(c.files.T1c?.name || '-')}</div>
              <div>${escapeHtml(c.files.T2?.name || '-')}</div>
              <div>${escapeHtml(c.files.mask?.name || '-')}</div>
            </div>

            <div class="kv-key">Submitted At</div>
            <div class="kv-val">${escapeHtml(c.pipeline?.submittedAt || '-')}</div>

            <div class="kv-key">Started At</div>
            <div class="kv-val">${escapeHtml(c.pipeline?.startedAt || '-')}</div>

            <div class="kv-key">Model Pipeline Version</div>
            <div class="kv-val"><strong>${escapeHtml(c.modelVersion)}</strong></div>
          </div>
        </section>

        <section class="card-veiling" aria-label="CurrentStepDetail">
          <h2 style="margin-bottom:14px;">Current Step Detail</h2>
          <div class="kv-list">
            <div class="kv-key">Step</div>
            <div class="kv-val"><strong>${escapeHtml(activeStep.title)}</strong></div>

            <div class="kv-key">Step Status</div>
            <div class="kv-val">${renderStatusBadge(activeStep.status)}</div>

            <div class="kv-key">Started At</div>
            <div class="kv-val">${escapeHtml(activeStep.startedAt || '-')}</div>

            <div class="kv-key">Step Description</div>
            <div class="kv-val">${escapeHtml(activeStep.description)}</div>
          </div>

          ${
            activeStep.message
              ? `<div class="alert" style="margin-top:14px; margin-bottom:0;">${escapeHtml(activeStep.message)}</div>`
              : ''
          }

          ${
            isFailed
              ? `
            <div style="margin-top:16px;">
              <button type="button" class="btn btn-primary" id="retry-proc-btn" style="width:100%;">Retry Technical Failure</button>
            </div>
          `
              : ''
          }
        </section>
      </aside>
    </div>
  `;

  root.innerHTML = renderAppShell(
    [
      { label: 'Dashboard', route: 'dashboard' },
      { label: 'Case History', route: 'case-history' },
      { label: c.caseCode, route: 'case-detail' },
      { label: 'Processing' },
    ],
    html
  );
  bindAppShellEvents(root);

  root.querySelector('#proc-refresh-btn')?.addEventListener('click', () => {
    if (c.analysisStatus === 'Processing') {
      advanceProcessingNow(c);
    } else {
      renderProcessingPage(root);
    }
    addToast('Status pipeline diperbarui.');
  });

  root.querySelector('#proc-dashboard-btn')?.addEventListener('click', () => {
    navigate('dashboard');
  });

  root.querySelector('#proc-open-result-btn')?.addEventListener('click', () => {
    navigate('results', { caseCode: c.caseCode, revision: c.revision });
  });

  root.querySelector('#retry-proc-btn')?.addEventListener('click', () => {
    confirmCaseQC(c);
  });
}
