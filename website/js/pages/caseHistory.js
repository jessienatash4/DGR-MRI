import { ANALYSIS_STATUSES, REVIEW_STATUSES } from '../data.js';
import {
  state,
  navigate,
  getPermittedCases,
  recordAuditEvent,
  addToast,
  notify,
  hasRole,
} from '../state.js';
import {
  renderAppShell,
  bindAppShellEvents,
  renderStatusBadge,
  showConfirmationDialog,
  escapeHtml,
} from '../components.js';

export function renderCaseHistoryPage(root) {
  const f = state.historyFilters;
  const allCases = getPermittedCases();
  const nonArchived = allCases.filter((c) => c.analysisStatus !== 'Archived');

  const totalCasesCount = nonArchived.length;
  const completedCount = nonArchived.filter((c) => c.analysisStatus === 'Completed').length;
  const inProgressCount = nonArchived.filter((c) => c.analysisStatus === 'Processing' || c.analysisStatus === 'Uploaded').length;
  const failedOrQCCount = nonArchived.filter((c) => ['QC Required', 'QC Failed', 'Failed'].includes(c.analysisStatus)).length;

  const modelVersions = [...new Set(allCases.map((c) => c.modelVersion))];

  let filtered = allCases.filter((c) => {
    if (f.analysisStatus === 'All' && c.analysisStatus === 'Archived') return false;
    if (f.analysisStatus !== 'All' && c.analysisStatus !== f.analysisStatus) return false;
    if (f.reviewStatus !== 'All' && c.reviewStatus !== f.reviewStatus) return false;
    if (f.modelVersion !== 'All' && c.modelVersion !== f.modelVersion) return false;
    if (f.search && !c.caseCode.toLowerCase().includes(f.search.toLowerCase())) return false;
    if (f.dateFrom && c.studyDate < f.dateFrom) return false;
    if (f.dateTo && c.studyDate > f.dateTo) return false;
    return true;
  });

  filtered = filtered.sort((a, b) => {
    if (f.sortBy === 'uploadDateDesc') return b.uploadDate.localeCompare(a.uploadDate);
    if (f.sortBy === 'studyDateDesc') return b.studyDate.localeCompare(a.studyDate);
    if (f.sortBy === 'statusAsc') return a.analysisStatus.localeCompare(b.analysisStatus);
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / f.pageSize));
  if (f.page > totalPages) f.page = totalPages;
  const startIdx = (f.page - 1) * f.pageSize;
  const paged = filtered.slice(startIdx, startIdx + f.pageSize);

  const canCreate = !hasRole('Auditor');
  const canArchive = hasRole('Administrator', 'Radiologist/Doctor');
  const canExport = hasRole('Administrator', 'Auditor');

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">Case History</h1>
      </div>
      <div class="btn-row">
        ${
          canExport
            ? `<button type="button" class="btn btn-outline" id="export-case-list-btn">Export List (CSV)</button>`
            : ''
        }
        ${
          canCreate
            ? `<button type="button" class="btn btn-primary" id="hist-new-analysis-btn">New Analysis</button>`
            : ''
        }
      </div>
    </div>

    <section class="grid-4" aria-label="CaseSummaryStrip">
      <div class="summary-card" data-strip-status="All">
        <span class="summary-card-label">Total Active Cases</span>
        <span class="summary-card-value">${totalCasesCount}</span>
      </div>
      <div class="summary-card" data-strip-status="Completed">
        <span class="summary-card-label">Completed</span>
        <span class="summary-card-value">${completedCount}</span>
      </div>
      <div class="summary-card" data-strip-status="Processing">
        <span class="summary-card-label">In Progress</span>
        <span class="summary-card-value">${inProgressCount}</span>
      </div>
      <div class="summary-card" data-strip-status="QC Required">
        <span class="summary-card-label">Failed / QC Required</span>
        <span class="summary-card-value">${failedOrQCCount}</span>
      </div>
    </section>

    <section class="card" aria-label="SearchAndFilterPanel">
      <div class="grid-3" style="margin-bottom:14px; gap:14px;">
        <div>
          <label class="form-label" for="hist-search">Search by Case Code</label>
          <input id="hist-search" type="text" class="form-input" value="${escapeHtml(f.search)}" placeholder="Masukkan case code..." />
        </div>
        <div>
          <label class="form-label" for="hist-analysis-status">Analysis Status</label>
          <select id="hist-analysis-status" class="form-select">
            <option value="All" ${f.analysisStatus === 'All' ? 'selected' : ''}>All Active (non-Archived)</option>
            ${ANALYSIS_STATUSES.map(
              (st) => `<option value="${st}" ${f.analysisStatus === st ? 'selected' : ''}>${st}</option>`
            ).join('')}
          </select>
        </div>
        <div>
          <label class="form-label" for="hist-review-status">Review Status</label>
          <select id="hist-review-status" class="form-select">
            <option value="All" ${f.reviewStatus === 'All' ? 'selected' : ''}>All</option>
            ${REVIEW_STATUSES.map(
              (st) => `<option value="${st}" ${f.reviewStatus === st ? 'selected' : ''}>${st}</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:0; gap:14px;">
        <div>
          <label class="form-label" for="hist-model-filter">Model Version</label>
          <select id="hist-model-filter" class="form-select">
            <option value="All" ${f.modelVersion === 'All' ? 'selected' : ''}>All</option>
            ${modelVersions.map((mv) => `<option value="${escapeHtml(mv)}" ${f.modelVersion === mv ? 'selected' : ''}>${escapeHtml(mv)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="form-label" for="hist-date-from">Study Date Dari</label>
          <input id="hist-date-from" type="date" class="form-input" value="${escapeHtml(f.dateFrom)}" />
        </div>
        <div>
          <label class="form-label" for="hist-date-to">Study Date Sampai</label>
          <input id="hist-date-to" type="date" class="form-input" value="${escapeHtml(f.dateTo)}" />
        </div>
        <div>
          <label class="form-label" for="hist-sort">Sorting</label>
          <select id="hist-sort" class="form-select">
            <option value="uploadDateDesc" ${f.sortBy === 'uploadDateDesc' ? 'selected' : ''}>Upload Date (Terbaru)</option>
            <option value="studyDateDesc" ${f.sortBy === 'studyDateDesc' ? 'selected' : ''}>Study Date (Terbaru)</option>
            <option value="statusAsc" ${f.sortBy === 'statusAsc' ? 'selected' : ''}>Analysis Status</option>
          </select>
        </div>
      </div>
    </section>

    <section class="card" aria-label="CaseTable">
      ${
        paged.length === 0
          ? `
        <div class="alert" style="margin-bottom:0;" aria-label="EmptyStatePanel">
          Tidak ada kasus yang cocok dengan kriteria pencarian dan filter.
        </div>
      `
          : `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Case Code</th>
                <th>Study Date</th>
                <th>Upload Date</th>
                <th>Analysis Status</th>
                <th>Prediction Summary</th>
                <th>Review Status</th>
                <th>Model Version</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${paged
                .map(
                  (c) => `
                <tr>
                  <td><strong>${escapeHtml(c.caseCode)}</strong> <span style="font-size:0.85rem; color:var(--text-muted);">(Rev ${c.revision})</span></td>
                  <td>${escapeHtml(c.studyDate)}</td>
                  <td>${escapeHtml(c.uploadDate)}</td>
                  <td>${renderStatusBadge(c.analysisStatus)}</td>
                  <td>
                    ${
                      c.analysisStatus === 'Completed' && c.result
                        ? `<strong>${escapeHtml(c.result.predictedClass)}</strong> (${escapeHtml(c.result.predictedClassDetail)})`
                        : `<span style="color:var(--text-muted);">—</span>`
                    }
                  </td>
                  <td>${renderStatusBadge(c.reviewStatus)}</td>
                  <td>${escapeHtml(c.modelVersion)}</td>
                  <td>
                    <div class="btn-row" style="gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" data-hist-open="${escapeHtml(c.caseCode)}" data-hist-rev="${c.revision}">Open Case</button>
                      ${
                        c.analysisStatus === 'Completed'
                          ? `<button type="button" class="btn btn-primary btn-sm" data-hist-result="${escapeHtml(c.caseCode)}" data-hist-rev="${c.revision}">Open Result</button>`
                          : ''
                      }
                      ${
                        canArchive && c.analysisStatus !== 'Archived'
                          ? `<button type="button" class="btn btn-outline btn-sm" data-hist-archive="${escapeHtml(c.caseCode)}" data-hist-rev="${c.revision}">Archive</button>`
                          : ''
                      }
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px;" aria-label="PaginationControls">
          <span style="font-size:0.92rem; color:var(--text-muted);">
            Menampilkan ${startIdx + 1}–${Math.min(startIdx + f.pageSize, filtered.length)} dari ${filtered.length} kasus
          </span>
          <div class="btn-row">
            <button type="button" class="btn btn-outline btn-sm" id="page-prev-btn" ${f.page <= 1 ? 'disabled' : ''}>Previous</button>
            <span style="font-size:0.92rem;">Halaman ${f.page} / ${totalPages}</span>
            <button type="button" class="btn btn-outline btn-sm" id="page-next-btn" ${f.page >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      `
      }
    </section>
  `;

  root.innerHTML = renderAppShell(
    [{ label: 'Dashboard', route: 'dashboard' }, { label: 'Case History' }],
    html
  );
  bindAppShellEvents(root);

  root.querySelector('#hist-new-analysis-btn')?.addEventListener('click', () => navigate('new-analysis'));

  root.querySelectorAll('[data-strip-status]').forEach((card) => {
    card.addEventListener('click', () => {
      f.analysisStatus = card.dataset.stripStatus;
      f.page = 1;
      renderCaseHistoryPage(root);
    });
  });

  root.querySelector('#hist-search')?.addEventListener('input', (e) => {
    f.search = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
    const el = root.querySelector('#hist-search');
    el.focus();
    el.setSelectionRange(f.search.length, f.search.length);
  });

  root.querySelector('#hist-analysis-status')?.addEventListener('change', (e) => {
    f.analysisStatus = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#hist-review-status')?.addEventListener('change', (e) => {
    f.reviewStatus = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#hist-model-filter')?.addEventListener('change', (e) => {
    f.modelVersion = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#hist-date-from')?.addEventListener('change', (e) => {
    f.dateFrom = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#hist-date-to')?.addEventListener('change', (e) => {
    f.dateTo = e.target.value;
    f.page = 1;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#hist-sort')?.addEventListener('change', (e) => {
    f.sortBy = e.target.value;
    renderCaseHistoryPage(root);
  });

  root.querySelector('#page-prev-btn')?.addEventListener('click', () => {
    if (f.page > 1) {
      f.page -= 1;
      renderCaseHistoryPage(root);
    }
  });

  root.querySelector('#page-next-btn')?.addEventListener('click', () => {
    if (f.page < totalPages) {
      f.page += 1;
      renderCaseHistoryPage(root);
    }
  });

  root.querySelectorAll('[data-hist-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('case-detail', {
        caseCode: btn.dataset.histOpen,
        revision: Number(btn.dataset.histRev),
        caseDetailTab: 'OverviewTab',
      });
    });
  });

  root.querySelectorAll('[data-hist-result]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('results', {
        caseCode: btn.dataset.histResult,
        revision: Number(btn.dataset.histRev),
      });
    });
  });

  root.querySelectorAll('[data-hist-archive]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.histArchive;
      const rev = Number(btn.dataset.histRev);
      showConfirmationDialog({
        title: 'Archive Case',
        message: `Arsipkan kasus ${code} (Rev ${rev})? Kasus yang diarsipkan tidak muncul pada daftar aktif (bukan hard delete).`,
        confirmLabel: 'Archive',
        onConfirm: () => {
          const target = state.cases.find((item) => item.caseCode === code && item.revision === rev);
          if (target) {
            target.analysisStatus = 'Archived';
            recordAuditEvent({
              category: 'ArchiveEvent',
              caseCode: target.caseCode,
              action: `Kasus Rev ${target.revision} diarsipkan`,
            });
            addToast(`Kasus ${target.caseCode} diarsipkan.`);
            notify();
          }
        },
      });
    });
  });

  root.querySelector('#export-case-list-btn')?.addEventListener('click', () => {
    const csvRows = [
      ['CaseCode', 'Revision', 'StudyDate', 'UploadDate', 'AnalysisStatus', 'PredictedClass', 'ReviewStatus', 'ModelVersion'].join(','),
      ...filtered.map((c) =>
        [
          c.caseCode,
          c.revision,
          c.studyDate,
          c.uploadDate,
          c.analysisStatus,
          c.analysisStatus === 'Completed' && c.result ? c.result.predictedClass : '',
          c.reviewStatus,
          c.modelVersion,
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'DGR_MRI_Case_History.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    recordAuditEvent({
      category: 'ResultEvent',
      action: 'Ekspor daftar kasus ke CSV',
    });
    addToast('Daftar kasus diekspor ke CSV.');
  });
}
