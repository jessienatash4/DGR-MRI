import { ANALYSIS_STATUSES } from '../data.js';
import { state, navigate, getPermittedCases, getActiveModel, hasRole } from '../state.js';
import { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } from '../components.js';

let dashSearch = '';
let dashStatus = 'All';
let dashDateFrom = '';
let dashDateTo = '';

export function renderDashboardPage(root) {
  const user = state.currentUser;
  const activeModel = getActiveModel();
  const cases = getPermittedCases().filter((c) => c.analysisStatus !== 'Archived');

  const totalCount = cases.length;
  const processingCount = cases.filter((c) => c.analysisStatus === 'Processing').length;
  const completedCount = cases.filter((c) => c.analysisStatus === 'Completed').length;
  const needsAttentionCount = cases.filter(
    (c) =>
      c.analysisStatus === 'QC Required' ||
      c.analysisStatus === 'QC Failed' ||
      c.analysisStatus === 'Failed' ||
      (c.analysisStatus === 'Completed' && c.reviewStatus === 'Awaiting Review')
  ).length;

  const filtered = getPermittedCases().filter((c) => {
    if (dashStatus === 'All' && c.analysisStatus === 'Archived') return false;
    if (dashStatus !== 'All' && c.analysisStatus !== dashStatus) return false;
    if (dashSearch && !c.caseCode.toLowerCase().includes(dashSearch.toLowerCase())) return false;
    if (dashDateFrom && c.studyDate < dashDateFrom) return false;
    if (dashDateTo && c.studyDate > dashDateTo) return false;
    return true;
  });

  const canCreate = !hasRole('Auditor');

  const html = `
    <section class="card" aria-label="WelcomeSection">
      <div class="page-header" style="margin-bottom:0;">
        <div>
          <h1 class="page-title" style="margin-bottom:6px;">Selamat datang, ${escapeHtml(user.displayName)}</h1>
          <div class="btn-row">
            <span class="badge badge-info">${escapeHtml(user.role)}</span>
            <span style="font-size:0.9rem; color:var(--text-muted);">Pembaruan terakhir: ${escapeHtml(state.lastUpdated)}</span>
          </div>
        </div>
        ${
          canCreate
            ? `<button type="button" class="btn btn-primary" id="dash-new-analysis-btn">New Analysis</button>`
            : ''
        }
      </div>
    </section>

    <section class="grid-4" aria-label="SummaryCardGrid">
      <button type="button" class="summary-card" data-shortcut-status="All">
        <span class="summary-card-label">Total Cases</span>
        <span class="summary-card-value">${totalCount}</span>
      </button>
      <button type="button" class="summary-card" data-shortcut-status="Processing">
        <span class="summary-card-label">Processing Cases</span>
        <span class="summary-card-value">${processingCount}</span>
      </button>
      <button type="button" class="summary-card" data-shortcut-status="Completed">
        <span class="summary-card-label">Completed Cases</span>
        <span class="summary-card-value">${completedCount}</span>
      </button>
      <button type="button" class="summary-card" data-shortcut-status="QC Required">
        <span class="summary-card-label">Needs Attention</span>
        <span class="summary-card-value">${needsAttentionCount}</span>
      </button>
    </section>

    <div class="grid-asymmetric">
      <section class="card" aria-label="RecentCasesSection">
        <div class="card-header-row">
          <h2 style="margin:0;">Recent Cases</h2>
          <div class="btn-row">
            ${
              canCreate
                ? `<button type="button" class="btn btn-primary btn-sm" id="quick-new-analysis-btn">Start New Analysis</button>`
                : ''
            }
            <button type="button" class="btn btn-outline btn-sm" id="quick-case-history-btn">Open Case History</button>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:18px; gap:12px;">
          <div>
            <label class="form-label" for="dash-search">Search Case Code</label>
            <input id="dash-search" type="text" class="form-input" value="${escapeHtml(dashSearch)}" placeholder="Case code..." />
          </div>
          <div>
            <label class="form-label" for="dash-status-filter">Status Filter</label>
            <select id="dash-status-filter" class="form-select">
              <option value="All" ${dashStatus === 'All' ? 'selected' : ''}>All Active</option>
              ${ANALYSIS_STATUSES.map(
                (st) => `<option value="${st}" ${dashStatus === st ? 'selected' : ''}>${st}</option>`
              ).join('')}
            </select>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="form-label" for="dash-date-from">Dari</label>
              <input id="dash-date-from" type="date" class="form-input" value="${escapeHtml(dashDateFrom)}" />
            </div>
            <div>
              <label class="form-label" for="dash-date-to">Sampai</label>
              <input id="dash-date-to" type="date" class="form-input" value="${escapeHtml(dashDateTo)}" />
            </div>
          </div>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="alert" style="margin-bottom:0;">
            Belum ada kasus yang sesuai dengan filter saat ini.
          </div>
        `
            : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Case Code</th>
                  <th>Upload Date</th>
                  <th>Status</th>
                  <th>Model Version</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .slice(0, 8)
                  .map(
                    (c) => `
                  <tr class="clickable-row" data-open-case="${escapeHtml(c.caseCode)}" data-open-rev="${c.revision}">
                    <td><strong>${escapeHtml(c.caseCode)}</strong></td>
                    <td>${escapeHtml(c.uploadDate)}</td>
                    <td>
                      <div class="btn-row" style="gap:6px;">
                        ${renderStatusBadge(c.analysisStatus)}
                        ${renderStatusBadge(c.reviewStatus)}
                      </div>
                    </td>
                    <td>${escapeHtml(c.modelVersion)}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-case-btn="${escapeHtml(c.caseCode)}" data-open-rev="${c.revision}">Open</button>
                    </td>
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

      <aside>
        <section class="card-veiling" aria-label="SystemNoticePanel">
          <h2 style="margin-bottom:14px;">System Notices</h2>

          <div class="card" style="padding:16px; margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
              <span>Model Availability</span>
              ${renderStatusBadge(activeModel.status)}
            </div>
            <div style="font-size:0.93rem;">
              Active Model: <strong>${escapeHtml(activeModel.id)}</strong> (${escapeHtml(activeModel.classifier)})
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:6px;">Maintenance Notice</div>
            <div style="font-size:0.93rem; color:var(--text-muted);">
              Hasil DGR-MRI adalah dukungan keputusan/hasil model, bukan diagnosis definitif dan tidak menggambarkan hasil yang belum selesai sebagai diagnosis.
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:0;">
            <div style="font-weight:600; margin-bottom:6px;">Data Quality Notice</div>
            <div style="font-size:0.93rem; color:var(--text-muted);">
              Konfigurasi menggunakan sekuens T1, T1c, dan T2 (FLAIR tidak termasuk) serta label mask 1, 2, dan 4.
            </div>
          </div>
        </section>
      </aside>
    </div>
  `;

  root.innerHTML = renderAppShell([{ label: 'Dashboard', route: 'dashboard' }], html);
  bindAppShellEvents(root);

  root.querySelector('#dash-new-analysis-btn')?.addEventListener('click', () => navigate('new-analysis'));
  root.querySelector('#quick-new-analysis-btn')?.addEventListener('click', () => navigate('new-analysis'));
  root.querySelector('#quick-case-history-btn')?.addEventListener('click', () => navigate('case-history'));

  root.querySelectorAll('[data-shortcut-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('case-history', { historyFilters: { analysisStatus: btn.dataset.shortcutStatus } });
    });
  });

  root.querySelector('#dash-search')?.addEventListener('input', (e) => {
    dashSearch = e.target.value;
    renderDashboardPage(root);
    const input = root.querySelector('#dash-search');
    input.focus();
    input.setSelectionRange(dashSearch.length, dashSearch.length);
  });

  root.querySelector('#dash-status-filter')?.addEventListener('change', (e) => {
    dashStatus = e.target.value;
    renderDashboardPage(root);
  });

  root.querySelector('#dash-date-from')?.addEventListener('change', (e) => {
    dashDateFrom = e.target.value;
    renderDashboardPage(root);
  });

  root.querySelector('#dash-date-to')?.addEventListener('change', (e) => {
    dashDateTo = e.target.value;
    renderDashboardPage(root);
  });

  root.querySelectorAll('[data-open-case]').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      navigate('case-detail', {
        caseCode: row.dataset.openCase,
        revision: Number(row.dataset.openRev),
        caseDetailTab: 'OverviewTab',
      });
    });
  });

  root.querySelectorAll('[data-open-case-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('case-detail', {
        caseCode: btn.dataset.openCaseBtn,
        revision: Number(btn.dataset.openRev),
        caseDetailTab: 'OverviewTab',
      });
    });
  });
}
