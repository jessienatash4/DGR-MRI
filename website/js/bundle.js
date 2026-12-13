(function () {
  'use strict';
  const __modules = {};
  const __cache = {};
  function __req(id) {
    if (__cache[id]) return __cache[id].exports;
    if (!__modules[id]) throw new Error('Module not found: ' + id);
    const mod = { exports: {} };
    __cache[id] = mod;
    __modules[id](mod.exports, __req, mod);
    return mod.exports;
  }
  __modules['./app.js'] = function (exports, __req, module) {
const { state, subscribe, resetInactivityTimer } = __req('./state.js');
const { escapeHtml } = __req('./components.js');
const { renderLoginPage } = __req('./pages/login.js');
const { renderDashboardPage } = __req('./pages/dashboard.js');
const { renderNewAnalysisPage } = __req('./pages/newAnalysis.js');
const { renderMRIReviewPage } = __req('./pages/mriReview.js');
const { renderProcessingPage } = __req('./pages/processing.js');
const { renderResultsPage } = __req('./pages/results.js');
const { renderCaseHistoryPage } = __req('./pages/caseHistory.js');
const { renderCaseDetailPage } = __req('./pages/caseDetail.js');
const { renderModelInfoPage } = __req('./pages/modelInfo.js');
const { renderSettingsAdminPage } = __req('./pages/settingsAdmin.js');

const appRoot = document.getElementById('app-root');
const toastRoot = document.getElementById('toast-root');

function renderToasts() {
  if (!toastRoot) return;
  if (state.toasts.length === 0) {
    toastRoot.innerHTML = '';
    return;
  }
  toastRoot.innerHTML = `
    <div class="toast-container">
      ${state.toasts.map((t) => `<div class="toast">${escapeHtml(t.message)}</div>`).join('')}
    </div>
  `;
}

function renderApp() {
  renderToasts();

  if (!state.currentUser || state.currentRoute === 'login') {
    renderLoginPage(appRoot);
    return;
  }

  switch (state.currentRoute) {
    case 'dashboard':
      renderDashboardPage(appRoot);
      break;
    case 'new-analysis':
      renderNewAnalysisPage(appRoot);
      break;
    case 'mri-review':
      renderMRIReviewPage(appRoot);
      break;
    case 'processing':
      renderProcessingPage(appRoot);
      break;
    case 'results':
      renderResultsPage(appRoot);
      break;
    case 'case-history':
      renderCaseHistoryPage(appRoot);
      break;
    case 'case-detail':
      renderCaseDetailPage(appRoot);
      break;
    case 'model-info':
      renderModelInfoPage(appRoot);
      break;
    case 'settings':
      renderSettingsAdminPage(appRoot);
      break;
    default:
      renderDashboardPage(appRoot);
      break;
  }
}

['click', 'keydown', 'mousemove'].forEach((evt) => {
  window.addEventListener(evt, () => {
    if (state.currentUser) {
      resetInactivityTimer();
    }
  }, { passive: true });
});

subscribe(renderApp);
renderApp();

  };
  __modules['./components.js'] = function (exports, __req, module) {
const { APP_META } = __req('./data.js');
const { state, navigate, logout, hasRole, getNotifications } = __req('./state.js');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStatusBadge(status) {
  let cls = 'badge-neutral';
  switch (status) {
    case 'Completed':
    case 'Reviewed':
    case 'Active':
      cls = status === 'Active' ? 'badge-active-lemon' : 'badge-success';
      break;
    case 'Processing':
    case 'Running':
    case 'Uploaded':
      cls = 'badge-info';
      break;
    case 'QC Required':
    case 'Awaiting Review':
    case 'Warning':
    case 'Requires Follow-up':
    case 'Testing':
      cls = 'badge-warning';
      break;
    case 'QC Failed':
    case 'Failed':
    case 'Inactive':
      cls = 'badge-danger';
      break;
    case 'Draft':
    case 'Archived':
    case 'Waiting':
    case 'Retired':
    default:
      cls = 'badge-neutral';
      break;
  }
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

function showConfirmationDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', requireReauth = false, onConfirm }) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-dialog">
        <h3 style="margin-bottom: 10px;">${escapeHtml(title)}</h3>
        <p style="margin-bottom: 18px;">${escapeHtml(message)}</p>
        ${
          requireReauth
            ? `
          <div class="form-group">
            <label class="form-label" for="reauth-confirm-input">Confirm Password / Re-authentication</label>
            <input id="reauth-confirm-input" type="password" class="form-input" placeholder="Enter active account password" />
            <span class="form-hint">Administrative changes require password confirmation and re-authentication.</span>
          </div>
        `
            : ''
        }
        <div class="btn-row" style="justify-content: flex-end; margin-top: 20px;">
          <button type="button" class="btn btn-outline" id="dialog-cancel">${escapeHtml(cancelLabel)}</button>
          <button type="button" class="btn btn-primary" id="dialog-confirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#dialog-cancel').addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });

  modalRoot.querySelector('#dialog-confirm').addEventListener('click', () => {
    if (requireReauth) {
      const val = modalRoot.querySelector('#reauth-confirm-input')?.value || '';
      if (!val.trim()) {
        alert('Konfirmasi password wajib diisi.');
        return;
      }
    }
    modalRoot.innerHTML = '';
    if (onConfirm) onConfirm();
  });
}

function renderCaseHeader(caseObj) {
  return `
    <div class="card-veiling" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px;">
      <div>
        <div style="font-size:0.88rem; color:var(--fright-night); font-weight:600;">Case Code</div>
        <div style="font-family:var(--font-heading); font-size:1.35rem; font-weight:700;">${escapeHtml(caseObj.caseCode)} <span style="font-size:0.95rem; font-weight:500;">(Rev ${caseObj.revision})</span></div>
        <div style="font-size:0.92rem; color:var(--text-muted); margin-top:4px;">
          Study Date: ${escapeHtml(caseObj.studyDate || '-')} · Model Version: ${escapeHtml(caseObj.modelVersion)}
        </div>
      </div>
      <div class="btn-row">
        ${renderStatusBadge(caseObj.analysisStatus)}
        ${renderStatusBadge(caseObj.reviewStatus)}
      </div>
    </div>
  `;
}

function renderAppShell(breadcrumbItems, pageHtml) {
  const user = state.currentUser;
  const route = state.currentRoute;
  const notifications = getNotifications();
  const isAdmin = hasRole('Administrator');
  const isAdminOrAuditor = hasRole('Administrator', 'Auditor');

  return `
    <div class="app-shell">
      <aside class="sidebar-navigation" aria-label="SidebarNavigation">
        <div class="sidebar-brand">
          <span class="app-logo-mark">DGR</span>
          <div>
            <div class="sidebar-brand-text">${escapeHtml(APP_META.appName)}</div>
            <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(APP_META.disclaimerText)}</div>
          </div>
        </div>

        <nav class="sidebar-menu">
          <button type="button" class="nav-item ${route === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
            Dashboard
          </button>
          ${
            hasRole('Radiologist/Doctor')
              ? `<button type="button" class="nav-item ${route === 'new-analysis' ? 'active' : ''}" data-nav="new-analysis">
            New Analysis
          </button>`
              : ''
          }
          <button type="button" class="nav-item ${route === 'case-history' || route === 'case-detail' || route === 'mri-review' || route === 'processing' || route === 'results' ? 'active' : ''}" data-nav="case-history">
            Case History
          </button>
          <button type="button" class="nav-item ${route === 'model-info' ? 'active' : ''}" data-nav="model-info">
            Model Information
          </button>
          <button type="button" class="nav-item ${route === 'settings' && state.settingsTab !== 'UserManagementTab' && state.settingsTab !== 'ModelManagementTab' && state.settingsTab !== 'AuditLogTab' && state.settingsTab !== 'DataRetentionTab' ? 'active' : ''}" data-nav="settings" data-tab="MyProfileTab">
            Settings
          </button>

          ${
            isAdmin || isAdminOrAuditor
              ? `
            <div class="sidebar-section-divider">Administration</div>
            <button type="button" class="nav-item ${route === 'settings' && ['UserManagementTab', 'ModelManagementTab', 'AuditLogTab', 'DataRetentionTab'].includes(state.settingsTab) ? 'active' : ''}" data-nav="settings" data-tab="${isAdmin ? 'UserManagementTab' : 'AuditLogTab'}">
              Administration
            </button>
          `
              : ''
          }
        </nav>

        <div class="sidebar-footer">
          <div>${escapeHtml(APP_META.versionLabel)}</div>
          <div style="margin-top:4px; opacity:0.85;">Role: ${escapeHtml(user?.role || '-')}</div>
        </div>
      </aside>

      <div class="shell-content-area">
        <header class="top-bar">
          <div class="topbar-breadcrumb" aria-label="Breadcrumb">
            ${breadcrumbItems
              .map((b, i) =>
                i === breadcrumbItems.length - 1
                  ? `<span>${escapeHtml(b.label)}</span>`
                  : `<a href="#" data-crumb-nav="${escapeHtml(b.route || '')}">${escapeHtml(b.label)}</a><span class="crumb-sep">/</span>`
              )
              .join('')}
          </div>

          <div class="topbar-actions">
            <div style="position:relative;">
              <button type="button" class="btn btn-outline btn-sm" id="notif-toggle-btn">
                Notifications ${notifications.length > 0 ? `<span class="badge badge-active-lemon">${notifications.length}</span>` : '(0)'}
              </button>
              <div class="dropdown-menu" id="notif-dropdown" hidden>
                <div style="font-weight:600; margin-bottom:8px; padding-bottom:6px; border-bottom:1px solid var(--veiling-waterfalls);">
                  Notifications
                </div>
                ${
                  notifications.length === 0
                    ? `<div style="font-size:0.9rem; color:var(--text-muted); padding:8px;">Tidak ada notifikasi aktif.</div>`
                    : notifications
                        .map(
                          (n) => `
                      <div class="dropdown-item" data-notif-route="${n.route}" data-notif-case="${escapeHtml(n.caseCode)}" data-notif-rev="${n.revision}">
                        <div style="font-weight:600; font-size:0.92rem;">${escapeHtml(n.text)}</div>
                      </div>
                    `
                        )
                        .join('')
                }
              </div>
            </div>

            <div style="position:relative;">
              <button type="button" class="btn btn-secondary btn-sm" id="profile-toggle-btn">
                ${escapeHtml(user?.displayName || 'User')} (${escapeHtml(user?.role || '')})
              </button>
              <div class="dropdown-menu" id="profile-dropdown" hidden style="width:250px;">
                <div style="padding:6px 10px 10px 10px; border-bottom:1px solid var(--veiling-waterfalls);">
                  <div style="font-weight:600;">${escapeHtml(user?.displayName || '')}</div>
                  <div style="font-size:0.86rem; color:var(--text-muted);">${escapeHtml(user?.email || '')}</div>
                  <div style="font-size:0.84rem; color:var(--fright-night); margin-top:2px;">${escapeHtml(user?.role || '')}</div>
                </div>
                <div class="dropdown-item" id="menu-open-settings">Settings &amp; Profile</div>
                <div class="dropdown-item" id="menu-logout" style="color:var(--status-danger-text); font-weight:600;">Logout</div>
              </div>
            </div>
          </div>
        </header>

        <main class="main-page-container">
          ${pageHtml}
        </main>
      </div>
    </div>
  `;
}

function bindAppShellEvents(root) {
  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav;
      const tab = btn.dataset.tab;
      navigate(target, tab ? { settingsTab: tab } : {});
    });
  });

  root.querySelectorAll('[data-crumb-nav]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.dataset.crumbNav;
      if (target) navigate(target);
    });
  });

  const notifBtn = root.querySelector('#notif-toggle-btn');
  const notifDrop = root.querySelector('#notif-dropdown');
  const profBtn = root.querySelector('#profile-toggle-btn');
  const profDrop = root.querySelector('#profile-dropdown');

  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (profDrop) profDrop.hidden = true;
    notifDrop.hidden = !notifDrop.hidden;
  });

  profBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (notifDrop) notifDrop.hidden = true;
    profDrop.hidden = !profDrop.hidden;
  });

  root.querySelectorAll('[data-notif-route]').forEach((item) => {
    item.addEventListener('click', () => {
      navigate(item.dataset.notifRoute, {
        caseCode: item.dataset.notifCase,
        revision: Number(item.dataset.notifRev),
      });
    });
  });

  root.querySelector('#menu-open-settings')?.addEventListener('click', () => {
    navigate('settings', { settingsTab: 'MyProfileTab' });
  });

  root.querySelector('#menu-logout')?.addEventListener('click', () => {
    logout();
  });

  document.addEventListener(
    'click',
    () => {
      if (notifDrop) notifDrop.hidden = true;
      if (profDrop) profDrop.hidden = true;
    },
    { once: true }
  );
}

  Object.defineProperty(exports, 'escapeHtml', { enumerable: true, get: () => escapeHtml });
  Object.defineProperty(exports, 'renderStatusBadge', { enumerable: true, get: () => renderStatusBadge });
  Object.defineProperty(exports, 'showConfirmationDialog', { enumerable: true, get: () => showConfirmationDialog });
  Object.defineProperty(exports, 'renderCaseHeader', { enumerable: true, get: () => renderCaseHeader });
  Object.defineProperty(exports, 'renderAppShell', { enumerable: true, get: () => renderAppShell });
  Object.defineProperty(exports, 'bindAppShellEvents', { enumerable: true, get: () => bindAppShellEvents });

  };
  __modules['./data.js'] = function (exports, __req, module) {
// Data dan konstanta spesifikasi sesuai dokumen widget tree DGR-MRI
// Seluruh label, status, batasan, dan informasi model mengacu langsung pada README.md dan 01–10.

const APP_META = {
  appName: 'DGR-MRI',
  appDescription: 'MRI-based diffuse glioma grading support',
  disclaimerText: 'Clinical decision-support / research-use status',
  versionLabel: 'Spec v1.0 (UI Prototype)',
  repoUrl: 'https://github.com/jessienatash4/DGR-MRI',
  qcRuleVersion: 'QC-Rule-1.0',
  activeModelId: 'DGR-MRI-ET-v1.0',
};

const ANALYSIS_STATUSES = [
  'Draft',
  'Uploaded',
  'QC Required',
  'QC Failed',
  'Processing',
  'Completed',
  'Failed',
  'Archived',
];

const REVIEW_STATUSES = [
  'Awaiting Review',
  'Reviewed',
  'Requires Follow-up',
];

const PIPELINE_STEPS = [
  {
    id: 'Step1_FileIntegrityCheck',
    title: 'File integrity check',
    description: 'Memastikan semua file utuh dan dapat dibaca.',
  },
  {
    id: 'Step2_VolumeImportAndSequenceMapping',
    title: 'Volume import and sequence mapping',
    description: 'Mengimpor tiga volume dan mengidentifikasi T1, T1c, T2.',
  },
  {
    id: 'Step3_GeometryAndMaskValidation',
    title: 'Geometry and mask validation',
    description: 'Memastikan mask sejajar dan label mask valid.',
  },
  {
    id: 'Step4_IntensityNormalization',
    title: 'Intensity normalization',
    description: 'Mengikuti preprocessing final yang sama dengan training; repository melakukan z-score per sekuens pada voxel dengan intensitas > 0.',
  },
  {
    id: 'Step5_RadiomicsFeatureExtraction',
    title: 'Radiomics feature extraction',
    description: 'Ekstraksi fitur 3D menggunakan PyRadiomics. Repository menggunakan image type Original dan kelompok fitur shape, first-order, GLCM, GLRLM, GLSZM, GLDM, dan NGTDM.',
  },
  {
    id: 'Step6_FeatureSchemaValidation',
    title: 'Feature schema validation',
    description: 'Memastikan nama, urutan, jumlah, dan definisi fitur sama dengan model yang diekspor.',
  },
  {
    id: 'Step7_ModelInference',
    title: 'Model inference',
    description: 'Menjalankan satu model produksi yang sudah dikunci versinya.',
  },
  {
    id: 'Step8_ThresholdAndCalibration',
    title: 'Threshold and calibration',
    description: 'Menerapkan threshold dan calibration object yang sudah ditetapkan saat model deployment.',
  },
  {
    id: 'Step9_SaveResultAndAuditRecord',
    title: 'Save result and audit record',
    description: 'Menyimpan hasil, versi pipeline/model, waktu, dan pengguna.',
  },
];

const DEPLOYMENT_VALIDATION_CHECKLIST = [
  { id: 'artifact_integrity', label: 'Integritas artefak' },
  { id: 'feature_schema', label: 'Feature schema' },
  { id: 'preprocessing_equivalence', label: 'Preprocessing equivalence' },
  { id: 'threshold_calibration', label: 'Threshold/calibration' },
  { id: 'smoke_test', label: 'Smoke test' },
  { id: 'validation_evidence', label: 'Validation evidence' },
  { id: 'rollback_version', label: 'Rollback version' },
];

const INITIAL_USERS = [
  {
    id: 'usr-rad-1',
    email: 'radiologist@hospital.org',
    displayName: 'dr. Nadia Kusuma, Sp.Rad',
    role: 'Radiologist/Doctor',
    department: 'Neuroradiology Unit',
    active: true,
    lastLogin: '2026-12-10 08:42',
  },
  {
    id: 'usr-admin-1',
    email: 'admin@hospital.org',
    displayName: 'Raka Pratama',
    role: 'Administrator',
    department: 'Clinical AI & IT Governance',
    active: true,
    lastLogin: '2026-12-10 09:15',
  },
  {
    id: 'usr-aud-1',
    email: 'auditor@hospital.org',
    displayName: 'Sinta Wijaya',
    role: 'Auditor',
    department: 'Quality & Compliance',
    active: true,
    lastLogin: '2026-12-09 16:05',
  },
  {
    id: 'usr-rad-2',
    email: 'inactive.doc@hospital.org',
    displayName: 'dr. Hendra Saputra, Sp.Rad',
    role: 'Radiologist/Doctor',
    department: 'Neuroradiology Unit',
    active: false,
    lastLogin: '2026-11-18 14:20',
  },
];

const INITIAL_SESSIONS = [
  {
    id: 'sess-current',
    device: 'Current Browser Session (HTTPS)',
    ip: '10.24.18.42',
    startedAt: '2026-12-11 00:05',
    current: true,
  },
  {
    id: 'sess-workstation',
    device: 'PACS Workstation #04',
    ip: '10.24.18.109',
    startedAt: '2026-12-10 13:40',
    current: false,
  },
];

const INITIAL_MODEL_VERSIONS = [
  {
    id: 'DGR-MRI-ET-v1.0',
    classifier: 'Extra Trees (300 trees, max_features=0.2, min_samples_leaf=1)',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0 (thr_cal=0.736, thr_raw=0.691)',
    effectiveDate: '2026-12-11',
    status: 'Active',
    changeLog: 'Final DGR-MRI Extra Trees model (AUC 0.979, Sens G4 0.908, Spec G2–3 0.940; 5x10 nested CV + logistic recalibration).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-RF-v1.0',
    classifier: 'Random Forest (500 trees, L1-selected)',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'cv-youden-oof-rf',
    effectiveDate: '2026-12-11',
    status: 'Testing',
    changeLog: 'Comparator Random Forest (AUC 0.977, Sens G4 0.913, Spec G2–3 0.944; ΔAUC +0.002 vs DGR-MRI, NS).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-LBL-v1.0',
    classifier: 'Logistic Regression (3 Mask Label Proportions)',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'mask-lblfrac-1-2-4-v1.0',
    featureSchemaVersion: 'lbl-frac-3feat-v1',
    thresholdVersion: 'cv-youden-oof-lbl',
    effectiveDate: '2026-12-11',
    status: 'Testing',
    changeLog: 'Strong mask-proportion baseline using lbl__frac_1/2/4 (AUC 0.976, Sens G4 0.929, Spec G2–3 0.913; ΔAUC +0.004, NS).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-LSVM-v1.0',
    classifier: 'Linear SVM (Sigmoid-Calibrated)',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'cv-youden-oof-svm',
    effectiveDate: '2026-12-11',
    status: 'Testing',
    changeLog: 'Comparator Linear SVM on 5x10 nested CV (AUC 0.970, Sens G4 0.910, Spec G2–3 0.928).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-ENLR-v1.0',
    classifier: 'Elastic-Net Logistic Regression',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'cv-youden-oof-enet',
    effectiveDate: '2026-12-11',
    status: 'Testing',
    changeLog: 'Comparator Elastic-Net Logistic Regression (AUC 0.965, Sens G4 0.906, Spec G2–3 0.930).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-KNN-v1.0',
    classifier: 'K-Nearest Neighbors (k ∈ {5, 11, 21})',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'thr_knn-youden-oof (mean=0.845, median=0.857)',
    effectiveDate: '2026-12-11',
    status: 'Testing',
    changeLog: 'Comparator KNN added in updated evaluation (AUC 0.961, Sens G4 0.895, Spec G2–3 0.917; ΔAUC +0.019 in favor of DGR-MRI).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: false,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
  {
    id: 'DGR-MRI-GNB-v1.0',
    classifier: 'Gaussian Naive Bayes',
    trainingDate: '2026-12-11',
    datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
    featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'thr_gnb-youden-oof (mean=0.856, median=0.947)',
    effectiveDate: '2026-12-11',
    status: 'Retired',
    changeLog: 'Comparator Gaussian Naive Bayes (AUC 0.958, Sens G4 0.907, Spec G2–3 0.915; ΔAUC +0.021 in favor of DGR-MRI).',
    checklist: {
      artifact_integrity: true,
      feature_schema: true,
      preprocessing_equivalence: true,
      threshold_calibration: true,
      smoke_test: true,
      validation_evidence: true,
      rollback_version: true,
    },
  },
];

function makeStepsAllCompleted() {
  return PIPELINE_STEPS.map((s, idx) => ({
    ...s,
    status: 'Completed',
    startedAt: `2026-12-10 09:${10 + idx}:04`,
    message: '',
  }));
}

const INITIAL_CASES = [
  {
    caseCode: 'DGR-2026-0142',
    revision: 1,
    studyDate: '2026-12-08',
    uploadDate: '2026-12-10 09:08',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '54',
    sex: 'Male',
    clinicalNotes: 'Lesi supratentorial frontal kanan; evaluasi pra-operasi.',
    dataUseConfirmed: true,
    analysisStatus: 'Completed',
    reviewStatus: 'Awaiting Review',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0142_T1.nii.gz', sizeMB: 28.4, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0142_T1c.nii.gz', sizeMB: 29.1, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0142_T2.nii.gz', sizeMB: 27.8, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0142_mask.nii.gz', sizeMB: 1.9, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (3D volume + labelmap)',
      seedVariant: 1,
    },
    maskStats: {
      uniqueLabels: [1, 2, 4],
      counts: { 1: 14280, 2: 28410, 4: 19650 },
      totalVoxels: 62340,
      coveragePct: '0.70%',
      isBinaryWarning: false,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: true,
        NoCriticalQCError: true,
      },
      reviewer: 'dr. Nadia Kusuma, Sp.Rad',
      timestamp: '2026-12-10 09:10',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: '',
    },
    pipeline: {
      submittedAt: '2026-12-10 09:10:02',
      startedAt: '2026-12-10 09:10:04',
      steps: makeStepsAllCompleted(),
      logs: [
        '[09:10:04] Step1_FileIntegrityCheck: T1, T1c, T2, mask readable.',
        '[09:11:04] Step2_VolumeImportAndSequenceMapping: Mapped T1, T1c, T2 (240x240x155).',
        '[09:12:04] Step3_GeometryAndMaskValidation: Labels [1, 2, 4] validated; affine consistent.',
        '[09:13:04] Step4_IntensityNormalization: Z-score per sequence on voxels > 0 completed.',
        '[09:14:04] Step5_RadiomicsFeatureExtraction: PyRadiomics 3D Original + lbl__frac_* extracted.',
        '[09:15:04] Step6_FeatureSchemaValidation: Schema match verified.',
        '[09:16:04] Step7_ModelInference: Executed locked artifact DGR-MRI-ET-v1.0 (Extra Trees, 296 features).',
        '[09:17:04] Step8_ThresholdAndCalibration: Applied logistic recalibration & Youden threshold >= 0.74 (youden-recal-v1.0).',
        '[09:18:04] Step9_SaveResultAndAuditRecord: Saved result and audit event.',
      ],
    },
    result: {
      predictedClass: 'Grade 4',
      predictedClassDetail: 'WHO CNS Grade 4',
      modelScore: 0.94,
      scoreValidatedForDisplay: true,
      appliedThreshold: '0.74 (youden-recal-v1.0)',
      inferenceTimestamp: '2026-12-10 09:18:04',
    },
    notes: [
      {
        id: 'note-1',
        author: 'dr. Nadia Kusuma, Sp.Rad',
        timestamp: '2026-12-10 09:25',
        text: 'Menunggu korelasi patologi anatomi dan status IDH molekuler.',
      },
    ],
  },
  {
    caseCode: 'DGR-2026-0139',
    revision: 1,
    studyDate: '2026-12-06',
    uploadDate: '2026-12-09 14:22',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '37',
    sex: 'Female',
    clinicalNotes: 'Lesi lobus temporal kiri tanpa penyangatan kontras signifikan.',
    dataUseConfirmed: true,
    analysisStatus: 'Completed',
    reviewStatus: 'Reviewed',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0139_T1.nii.gz', sizeMB: 26.9, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0139_T1c.nii.gz', sizeMB: 27.2, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0139_T2.nii.gz', sizeMB: 27.0, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0139_mask.nii.gz', sizeMB: 1.6, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (3D volume + labelmap)',
      seedVariant: 2,
    },
    maskStats: {
      uniqueLabels: [1, 2, 4],
      counts: { 1: 4200, 2: 24900, 4: 1120 },
      totalVoxels: 30220,
      coveragePct: '0.34%',
      isBinaryWarning: false,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: true,
        NoCriticalQCError: true,
      },
      reviewer: 'dr. Nadia Kusuma, Sp.Rad',
      timestamp: '2026-12-09 14:28',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: '',
    },
    pipeline: {
      submittedAt: '2026-12-09 14:28:10',
      startedAt: '2026-12-09 14:28:12',
      steps: makeStepsAllCompleted(),
      logs: [
        '[14:28:12] Pipeline completed successfully for DGR-2026-0139.',
      ],
    },
    result: {
      predictedClass: 'Lower grade',
      predictedClassDetail: 'WHO CNS Grade 2–3',
      modelScore: 0.18,
      scoreValidatedForDisplay: true,
      appliedThreshold: '0.74 (youden-recal-v1.0)',
      inferenceTimestamp: '2026-12-09 14:33:45',
    },
    notes: [
      {
        id: 'note-2',
        author: 'dr. Nadia Kusuma, Sp.Rad',
        timestamp: '2026-12-09 15:10',
        text: 'Hasil tinjauan radiolog sesuai dengan rencana pembahasan tumor board.',
      },
    ],
  },
  {
    caseCode: 'DGR-2026-0145',
    revision: 1,
    studyDate: '2026-12-10',
    uploadDate: '2026-12-10 11:05',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '',
    sex: '',
    clinicalNotes: 'Input baru menunggu konfirmasi QC visual dan label mask.',
    dataUseConfirmed: true,
    analysisStatus: 'QC Required',
    reviewStatus: 'Awaiting Review',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0145_T1.nii.gz', sizeMB: 29.0, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0145_T1c.nii.gz', sizeMB: 29.3, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0145_T2.nii.gz', sizeMB: 28.1, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0145_mask.nii.gz', sizeMB: 1.8, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (3D volume + labelmap)',
      seedVariant: 3,
    },
    maskStats: {
      uniqueLabels: [1, 2, 4],
      counts: { 1: 9820, 2: 18540, 4: 11210 },
      totalVoxels: 39570,
      coveragePct: '0.44%',
      isBinaryWarning: false,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: false,
        ExpectedMaskLabelsPresent: true,
        NoCriticalQCError: true,
      },
      reviewer: '',
      timestamp: '',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: '',
    },
    pipeline: null,
    result: null,
    notes: [],
  },
  {
    caseCode: 'DGR-2026-0144',
    revision: 1,
    studyDate: '2026-12-10',
    uploadDate: '2026-12-10 10:40',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '61',
    sex: 'Male',
    clinicalNotes: '',
    dataUseConfirmed: true,
    analysisStatus: 'Processing',
    reviewStatus: 'Awaiting Review',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0144_T1.nii.gz', sizeMB: 27.6, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0144_T1c.nii.gz', sizeMB: 28.0, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0144_T2.nii.gz', sizeMB: 27.5, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0144_mask.nii.gz', sizeMB: 2.0, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (3D volume + labelmap)',
      seedVariant: 1,
    },
    maskStats: {
      uniqueLabels: [1, 2, 4],
      counts: { 1: 11200, 2: 20400, 4: 15800 },
      totalVoxels: 47400,
      coveragePct: '0.53%',
      isBinaryWarning: false,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: true,
        NoCriticalQCError: true,
      },
      reviewer: 'dr. Nadia Kusuma, Sp.Rad',
      timestamp: '2026-12-10 10:45',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: '',
    },
    pipeline: {
      submittedAt: '2026-12-10 10:45:10',
      startedAt: '2026-12-10 10:45:12',
      steps: PIPELINE_STEPS.map((s, idx) => ({
        ...s,
        status: idx < 4 ? 'Completed' : idx === 4 ? 'Running' : 'Waiting',
        startedAt: idx <= 4 ? `2026-12-10 10:45:${12 + idx * 8}` : '',
        message: idx === 4 ? 'Extracting 3D shape, first-order, and texture features (Original image).' : '',
      })),
      logs: [
        '[10:45:12] Step1_FileIntegrityCheck: Completed',
        '[10:45:20] Step2_VolumeImportAndSequenceMapping: Completed',
        '[10:45:28] Step3_GeometryAndMaskValidation: Completed',
        '[10:45:36] Step4_IntensityNormalization: Completed',
        '[10:45:44] Step5_RadiomicsFeatureExtraction: Running PyRadiomics 3D...',
      ],
    },
    result: null,
    notes: [],
  },
  {
    caseCode: 'DGR-2026-0136',
    revision: 1,
    studyDate: '2026-12-04',
    uploadDate: '2026-12-08 16:12',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '48',
    sex: 'Female',
    clinicalNotes: 'Mask biner terdeteksi saat QC awal.',
    dataUseConfirmed: true,
    analysisStatus: 'QC Failed',
    reviewStatus: 'Requires Follow-up',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0136_T1.nii.gz', sizeMB: 26.5, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0136_T1c.nii.gz', sizeMB: 26.8, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0136_T2.nii.gz', sizeMB: 26.4, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0136_mask_binary.nii.gz', sizeMB: 1.2, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (Binary mask warning)',
      seedVariant: 2,
    },
    maskStats: {
      uniqueLabels: [1],
      counts: { 1: 31500, 2: 0, 4: 0 },
      totalVoxels: 31500,
      coveragePct: '0.35%',
      isBinaryWarning: true,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: false,
        NoCriticalQCError: false,
      },
      reviewer: 'dr. Nadia Kusuma, Sp.Rad',
      timestamp: '2026-12-08 16:25',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: 'Mask hanya berisi label biner 0/1. Pipeline repository memakai label 1, 2, dan 4; mask biner 0/1 tidak boleh otomatis diterima sebagai ekuivalen mask 0/1/2/4.',
    },
    pipeline: null,
    result: null,
    notes: [],
  },
  {
    caseCode: 'DGR-2026-0131',
    revision: 1,
    studyDate: '2026-11-29',
    uploadDate: '2026-12-02 10:15',
    ownerId: 'usr-rad-1',
    department: 'Neuroradiology Unit',
    age: '52',
    sex: 'Male',
    clinicalNotes: '',
    dataUseConfirmed: true,
    analysisStatus: 'Archived',
    reviewStatus: 'Reviewed',
    modelVersion: 'DGR-MRI-ET-v1.0',
    preprocessingVersion: 'zscore-gt0-bin32-v1.0',
    featurePipelineVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
    thresholdVersion: 'youden-recal-v1.0',
    files: {
      T1: { name: 'DGR-2026-0131_T1.nii.gz', sizeMB: 27.1, format: '.nii.gz', confirmedSequence: 'T1', readable: true },
      T1c: { name: 'DGR-2026-0131_T1c.nii.gz', sizeMB: 27.5, format: '.nii.gz', confirmedSequence: 'T1c', readable: true },
      T2: { name: 'DGR-2026-0131_T2.nii.gz', sizeMB: 27.2, format: '.nii.gz', confirmedSequence: 'T2', readable: true },
      mask: { name: 'DGR-2026-0131_mask.nii.gz', sizeMB: 1.7, format: '.nii.gz', readable: true },
    },
    geometry: {
      dimensions: '240 × 240 × 155',
      voxelSpacing: '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: 'Verified (3D volume + labelmap)',
      seedVariant: 3,
    },
    maskStats: {
      uniqueLabels: [1, 2, 4],
      counts: { 1: 8400, 2: 19200, 4: 9100 },
      totalVoxels: 36700,
      coveragePct: '0.41%',
      isBinaryWarning: false,
      unknownLabels: [],
    },
    qc: {
      checklist: {
        AllSequencesReadable: true,
        SequenceIdentityConfirmed: true,
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: true,
        NoCriticalQCError: true,
      },
      reviewer: 'dr. Nadia Kusuma, Sp.Rad',
      timestamp: '2026-12-02 10:20',
      ruleVersion: 'QC-Rule-1.0',
      rejectionReason: '',
    },
    pipeline: {
      submittedAt: '2026-12-02 10:20:05',
      startedAt: '2026-12-02 10:20:07',
      steps: makeStepsAllCompleted(),
      logs: ['[10:25:10] Completed.'],
    },
    result: {
      predictedClass: 'Grade 4',
      predictedClassDetail: 'WHO CNS Grade 4',
      modelScore: 0.89,
      scoreValidatedForDisplay: true,
      appliedThreshold: '0.74 (youden-recal-v1.0)',
      inferenceTimestamp: '2026-12-02 10:25:10',
    },
    notes: [],
  },
];

const INITIAL_AUDIT_LOG = [
  {
    id: 'aud-1',
    timestamp: '2026-12-10 09:08:11',
    user: 'radiologist@hospital.org',
    role: 'Radiologist/Doctor',
    category: 'UploadEvent',
    caseCode: 'DGR-2026-0142',
    action: 'Membuat kasus dan mengunggah T1, T1c, T2, serta tumor segmentation mask',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-10 09:10:02',
    user: 'radiologist@hospital.org',
    role: 'Radiologist/Doctor',
    category: 'QCEvent',
    caseCode: 'DGR-2026-0142',
    action: 'Confirm QC (QC-Rule-1.0) — semua checklist terpenuhi',
  },
  {
    id: 'aud-3',
    timestamp: '2026-12-10 09:18:04',
    user: 'system-worker',
    role: 'System',
    category: 'ResultEvent',
    caseCode: 'DGR-2026-0142',
    action: 'Model inference completed using DGR-MRI-ET-v1.0 (Extra Trees, thr >= 0.74)',
  },
  {
    id: 'aud-4',
    timestamp: '2026-12-10 10:45:10',
    user: 'radiologist@hospital.org',
    role: 'Radiologist/Doctor',
    category: 'ProcessingEvent',
    caseCode: 'DGR-2026-0144',
    action: 'Memulai pipeline preprocessing dan radiomics 3D',
  },
  {
    id: 'aud-5',
    timestamp: '2026-12-08 16:25:00',
    user: 'radiologist@hospital.org',
    role: 'Radiologist/Doctor',
    category: 'QCEvent',
    caseCode: 'DGR-2026-0136',
    action: 'QC Failed — mask biner 0/1 tidak sesuai dengan MASK_LABELS = (1, 2, 4)',
  },
  {
    id: 'aud-6',
    timestamp: '2026-12-02 10:30:00',
    user: 'radiologist@hospital.org',
    role: 'Radiologist/Doctor',
    category: 'ArchiveEvent',
    caseCode: 'DGR-2026-0131',
    action: 'Kasus diarsipkan (status berubah menjadi Archived)',
  },
];

const EVALUATION_RESULTS = {
  cohort: {
    nTotal: 494,
    nLower: 98,
    nGrade4: 396,
    outerFolds: 5,
    innerFolds: 5,
    repeats: 10,
    nFeatures: 296,
    binCount: 32,
  },
  finalModelMeta: {
    key: 'dgr_mri',
    name: 'DGR-MRI (Extra Trees)',
    artifact: 'models/dgr_mri.joblib',
    nTrees: 300,
    maxFeatures: 0.2,
    minSamplesLeaf: 1,
    recalSlope: 1.552,
    recalIntercept: -0.223,
    thrRaw: 0.691,
    thrCal: 0.7361,
    thrMeanOof: 0.7397,
    thrMedianOof: 0.7533,
    permObservedAuc: 0.979,
    permNullMean: 0.496,
    permNullSd: 0.038,
    permNullRange: '0.396–0.610',
    permPValue: '< 0.0050 (200 permutations; 0/200 random >= observed)',
  },
  models: [
    {
      key: 'dgr_mri',
      label: 'DGR-MRI (Extra Trees)',
      group: 'Final Model',
      auc: 0.9794,
      ciLo: 0.9678,
      ciHi: 0.9886,
      aucSd: 0.0031,
      prAucLower: 0.9307,
      brier: 0.0449,
      brierRecal: 0.0434,
      calSlopeRecal: 0.9645,
      accuracy: 0.9146,
      sensG4: 0.9083,
      specLower: 0.9398,
      balAcc: 0.9241,
      macroF1: 0.8792,
      deltaAuc: null,
      deltaCi: 'Reference',
      conclusion: 'Selected Final Model (thr_cal = 0.736)',
    },
    {
      key: 'rf',
      label: 'Random Forest',
      group: 'Radiomics ML',
      auc: 0.9771,
      ciLo: 0.9589,
      ciHi: 0.9907,
      aucSd: 0.0045,
      prAucLower: 0.9381,
      brier: 0.0461,
      brierRecal: 0.0399,
      calSlopeRecal: 0.9623,
      accuracy: 0.9190,
      sensG4: 0.9129,
      specLower: 0.9439,
      balAcc: 0.9284,
      macroF1: 0.8851,
      deltaAuc: 0.0025,
      deltaCi: '-0.0059 to +0.0128',
      conclusion: 'No statistically significant difference',
    },
    {
      key: 'lbl_only',
      label: 'Logistic Reg. (3 Mask Features)',
      group: 'Mask Baseline',
      auc: 0.9758,
      ciLo: 0.9555,
      ciHi: 0.9912,
      aucSd: 0.0026,
      prAucLower: 0.9429,
      brier: 0.0716,
      brierRecal: 0.0470,
      calSlopeRecal: 0.9140,
      accuracy: 0.9261,
      sensG4: 0.9293,
      specLower: 0.9133,
      balAcc: 0.9213,
      macroF1: 0.8917,
      deltaAuc: 0.0035,
      deltaCi: '-0.0060 to +0.0144',
      conclusion: 'No statistically significant difference',
    },
    {
      key: 'svm',
      label: 'Linear SVM (Calibrated)',
      group: 'Radiomics ML',
      auc: 0.9696,
      ciLo: 0.9517,
      ciHi: 0.9834,
      aucSd: 0.0042,
      prAucLower: 0.8891,
      brier: 0.0504,
      brierRecal: 0.0503,
      calSlopeRecal: 0.9774,
      accuracy: 0.9134,
      sensG4: 0.9098,
      specLower: 0.9276,
      balAcc: 0.9187,
      macroF1: 0.8768,
      deltaAuc: 0.0098,
      deltaCi: '+0.0005 to +0.0199',
      conclusion: 'DGR-MRI significantly higher',
    },
    {
      key: 'enet',
      label: 'Elastic-Net Logistic Regression',
      group: 'Radiomics ML',
      auc: 0.9653,
      ciLo: 0.9462,
      ciHi: 0.9800,
      aucSd: 0.0049,
      prAucLower: 0.8650,
      brier: 0.0684,
      brierRecal: 0.0542,
      calSlopeRecal: 0.9752,
      accuracy: 0.9103,
      sensG4: 0.9056,
      specLower: 0.9296,
      balAcc: 0.9176,
      macroF1: 0.8732,
      deltaAuc: 0.0141,
      deltaCi: '+0.0046 to +0.0246',
      conclusion: 'DGR-MRI significantly higher',
    },
    {
      key: 'knn',
      label: 'K-Nearest Neighbors (KNN)',
      group: 'Radiomics ML',
      auc: 0.9607,
      ciLo: 0.9407,
      ciHi: 0.9777,
      aucSd: 0.0075,
      prAucLower: 0.8696,
      brier: 0.0551,
      brierRecal: 0.0600,
      calSlopeRecal: 0.8990,
      accuracy: 0.8992,
      sensG4: 0.8947,
      specLower: 0.9173,
      balAcc: 0.9060,
      macroF1: 0.8589,
      deltaAuc: 0.0190,
      deltaCi: '+0.0068 to +0.0331',
      conclusion: 'DGR-MRI significantly higher (thr_knn mean = 0.845)',
    },
    {
      key: 'gnb',
      label: 'Gaussian Naive Bayes',
      group: 'Radiomics ML',
      auc: 0.9584,
      ciLo: 0.9340,
      ciHi: 0.9774,
      aucSd: 0.0085,
      prAucLower: 0.8540,
      brier: 0.0698,
      brierRecal: 0.0541,
      calSlopeRecal: 0.9830,
      accuracy: 0.9083,
      sensG4: 0.9066,
      specLower: 0.9153,
      balAcc: 0.9109,
      macroF1: 0.8696,
      deltaAuc: 0.0211,
      deltaCi: '+0.0085 to +0.0367',
      conclusion: 'DGR-MRI significantly higher (thr_gnb mean = 0.856)',
    },
    {
      key: 'age_volume',
      label: 'Age + Tumor Volume',
      group: 'Clinical Baseline',
      auc: 0.8412,
      ciLo: 0.7915,
      ciHi: 0.8846,
      aucSd: 0.0031,
      prAucLower: 0.5981,
      brier: 0.1589,
      brierRecal: 0.1134,
      calSlopeRecal: 0.9719,
      accuracy: 0.7409,
      sensG4: 0.7386,
      specLower: 0.7500,
      balAcc: 0.7443,
      macroF1: 0.6776,
      deltaAuc: 0.1379,
      deltaCi: '+0.0982 to +0.1849',
      conclusion: 'DGR-MRI significantly higher',
    },
    {
      key: 'age_sex',
      label: 'Age + Sex',
      group: 'Clinical Baseline',
      auc: 0.7998,
      ciLo: 0.7456,
      ciHi: 0.8497,
      aucSd: 0.0017,
      prAucLower: 0.4915,
      brier: 0.1785,
      brierRecal: 0.1264,
      calSlopeRecal: 0.9677,
      accuracy: 0.7858,
      sensG4: 0.8083,
      specLower: 0.6949,
      balAcc: 0.7516,
      macroF1: 0.7105,
      deltaAuc: 0.1786,
      deltaCi: '+0.1301 to +0.2314',
      conclusion: 'DGR-MRI significantly higher',
    },
    {
      key: 'volume',
      label: 'Tumor Volume Only',
      group: 'Clinical Baseline',
      auc: 0.6888,
      ciLo: 0.6262,
      ciHi: 0.7480,
      aucSd: 0.0024,
      prAucLower: 0.4047,
      brier: 0.2186,
      brierRecal: 0.1454,
      calSlopeRecal: 0.9504,
      accuracy: 0.6464,
      sensG4: 0.6338,
      specLower: 0.6969,
      balAcc: 0.6654,
      macroF1: 0.5902,
      deltaAuc: 0.2913,
      deltaCi: '+0.2337 to +0.3528',
      conclusion: 'DGR-MRI significantly higher',
    },
    {
      key: 'dummy',
      label: 'Majority Class Dummy',
      group: 'Clinical Baseline',
      auc: 0.4929,
      ciLo: 0.4750,
      ciHi: 0.5103,
      aucSd: 0.0000,
      prAucLower: 0.1961,
      brier: 0.1590,
      brierRecal: 0.1590,
      calSlopeRecal: 0.6609,
      accuracy: 0.8016,
      sensG4: 1.0000,
      specLower: 0.0000,
      balAcc: 0.5000,
      macroF1: 0.4449,
      deltaAuc: 0.4864,
      deltaCi: '+0.4640 to +0.5094',
      conclusion: 'DGR-MRI significantly higher',
    },
  ],
  confusionMatrixDgrMri: {
    tn: 92.1,
    fp: 5.9,
    fn: 36.3,
    tp: 359.7,
    specPct: 93.98,
    sensPct: 90.83,
  },
  rocCurves: {
    dgr_mri: [[0.0, 0.0], [0.0, 0.1768], [0.0, 0.6793], [0.0102, 0.8409], [0.0306, 0.8838], [0.0612, 0.8939], [0.0612, 0.9369], [0.0816, 0.947], [0.1122, 0.952], [0.1531, 0.9621], [0.1633, 0.9697], [0.1837, 0.9773], [0.2041, 0.9798], [0.2449, 0.9899], [0.2755, 0.9949], [0.7755, 0.9975], [1.0, 1.0]],
    knn: [[0.0, 0.0], [0.0102, 0.6919], [0.0102, 0.8056], [0.0204, 0.8207], [0.0408, 0.8485], [0.0408, 0.8788], [0.0714, 0.8939], [0.0816, 0.9268], [0.1224, 0.9343], [0.1429, 0.947], [0.1633, 0.952], [0.2143, 0.9621], [0.2449, 0.9773], [0.2755, 0.9823], [0.398, 0.9874], [0.4694, 0.9949], [0.898, 1.0], [1.0, 1.0]],
    gnb: [[0.0, 0.0], [0.0102, 0.2071], [0.0102, 0.8485], [0.0408, 0.8737], [0.051, 0.9116], [0.0714, 0.9217], [0.0918, 0.9293], [0.1224, 0.9394], [0.1429, 0.9495], [0.1837, 0.9571], [0.2245, 0.9646], [0.2653, 0.9747], [0.2959, 0.9874], [0.3571, 0.9899], [0.4184, 0.9924], [0.8265, 0.9949], [1.0, 1.0]],
  },
  calibrationDgrMri: {
    raw: [[0.104, 0.02], [0.3798, 0.3061], [0.7169, 0.7551], [0.9013, 0.96], [0.9526, 0.9796], [0.9754, 1.0], [0.9869, 1.0], [0.9936, 1.0], [0.9968, 1.0], [0.9991, 1.0]],
    recal: [[0.0331, 0.02], [0.2913, 0.3061], [0.7565, 0.7551], [0.9564, 0.96], [0.9864, 0.9796], [0.9951, 1.0], [0.998, 1.0], [0.9993, 1.0], [0.9997, 1.0], [0.9999, 1.0]],
  },
  topFeatures: [
    { feature: 'lbl__frac_2', finalImp: 0.0941, cvImp: 0.0987, rhoAge: -0.3310, rhoVol: -0.1447 },
    { feature: 'lbl__frac_4', finalImp: 0.0869, cvImp: 0.0898, rhoAge: 0.3621, rhoVol: 0.0547 },
    { feature: 't1c__original_firstorder_90Percentile', finalImp: 0.0586, cvImp: 0.0556, rhoAge: 0.3733, rhoVol: 0.0647 },
    { feature: 't1c__original_firstorder_Variance', finalImp: 0.0542, cvImp: 0.0514, rhoAge: 0.2727, rhoVol: 0.2601 },
    { feature: 't1c__original_glszm_ZoneEntropy', finalImp: 0.0479, cvImp: 0.0503, rhoAge: 0.3834, rhoVol: 0.2933 },
    { feature: 't1c__original_firstorder_MeanAbsoluteDeviation', finalImp: 0.0379, cvImp: 0.0419, rhoAge: 0.2672, rhoVol: 0.2096 },
    { feature: 't1c__original_firstorder_Mean', finalImp: 0.0295, cvImp: 0.0288, rhoAge: 0.4373, rhoVol: -0.1219 },
    { feature: 't1c__original_firstorder_Maximum', finalImp: 0.0239, cvImp: 0.0247, rhoAge: 0.1859, rhoVol: 0.5104 },
    { feature: 't1c__original_firstorder_Range', finalImp: 0.0209, cvImp: 0.0208, rhoAge: 0.1398, rhoVol: 0.5641 },
    { feature: 't1c__original_glcm_InverseVariance', finalImp: 0.0201, cvImp: 0.0183, rhoAge: -0.2377, rhoVol: -0.1151 },
    { feature: 'lbl__frac_1', finalImp: 0.0194, cvImp: 0.0203, rhoAge: 0.2825, rhoVol: 0.2975 },
    { feature: 't1c__original_glcm_ClusterShade', finalImp: 0.0179, cvImp: 0.0191, rhoAge: 0.2383, rhoVol: 0.1447 },
  ],
  ablation: [
    { subset: 'All features (T1 + T1c + T2 + shape + lbl)', nFeatures: 296, auc: 0.9802, sd: 0.0013 },
    { subset: 'Mask label proportions only (lbl__frac_1/2/4)', nFeatures: 3, auc: 0.9749, sd: 0.0020 },
    { subset: 'Without shape & without mask proportions', nFeatures: 279, auc: 0.9720, sd: 0.0014 },
    { subset: 'Without mask proportions (radiomics only)', nFeatures: 293, auc: 0.9707, sd: 0.0028 },
    { subset: 'T1c sequence only', nFeatures: 93, auc: 0.9656, sd: 0.0024 },
    { subset: 'First-order intensity features only', nFeatures: 54, auc: 0.9600, sd: 0.0018 },
    { subset: '3D texture features only (GLCM/GLRLM/GLSZM/GLDM/NGTDM)', nFeatures: 225, auc: 0.9557, sd: 0.0010 },
    { subset: 'T2 sequence only', nFeatures: 93, auc: 0.8559, sd: 0.0110 },
    { subset: 'T1 sequence only', nFeatures: 93, auc: 0.8022, sd: 0.0028 },
    { subset: '3D shape features only', nFeatures: 14, auc: 0.7485, sd: 0.0121 },
  ],
  subgroups: [
    { groupBy: 'WHO 2021 Diagnosis', subgroup: 'Astrocytoma, IDH-mutant', n: 90, gradeMix: 'G2: 35, G3: 27, G4: 28', propCorrect: 0.786, ci95: '0.690–0.858' },
    { groupBy: 'WHO 2021 Diagnosis', subgroup: 'Astrocytoma, IDH-wildtype', n: 23, gradeMix: 'G2: 10, G3: 13', propCorrect: 0.943, ci95: '0.772–0.988' },
    { groupBy: 'WHO 2021 Diagnosis', subgroup: 'Glioblastoma, IDH-wildtype', n: 368, gradeMix: 'G4: 368', propCorrect: 0.941, ci95: '0.912–0.961' },
    { groupBy: 'IDH Status', subgroup: 'IDH-mutant', n: 103, gradeMix: 'G2: 46, G3: 29, G4: 28', propCorrect: 0.813, ci95: '0.727–0.876' },
    { groupBy: 'IDH Status', subgroup: 'IDH-wildtype', n: 391, gradeMix: 'G2: 10, G3: 13, G4: 368', propCorrect: 0.941, ci95: '0.914–0.961' },
  ],
  subsetAuc: [
    { subset: 'Lower grade vs. Glioblastoma (GBM)', n: 466, posNeg: '368 / 98', dgrAuc: 0.985, dgrCi: '0.975–0.992', rfAuc: 0.982, lblAuc: 0.979, svmAuc: 0.977, note: 'Primary GBM contrast' },
    { subset: 'Lower grade vs. Grade 4 non-GBM', n: 126, posNeg: '28 / 98', dgrAuc: 0.909, dgrCi: '0.849–0.953', rfAuc: 0.916, lblAuc: 0.930, svmAuc: 0.869, note: 'Wide CI (minority class < 30)' },
    { subset: 'Lower grade IDH-wildtype vs. GBM', n: 391, posNeg: '368 / 23', dgrAuc: 0.984, dgrCi: '0.969–0.994', rfAuc: 0.989, lblAuc: 0.975, svmAuc: 0.977, note: 'Wide CI (minority class < 30)' },
    { subset: 'Lower grade IDH-mutant vs. Grade 4 IDH-mutant', n: 103, posNeg: '28 / 75', dgrAuc: 0.914, dgrCi: '0.865–0.958', rfAuc: 0.918, lblAuc: 0.938, svmAuc: 0.890, note: 'Within IDH-mutant astrocytoma' },
  ],
};

  Object.defineProperty(exports, 'APP_META', { enumerable: true, get: () => APP_META });
  Object.defineProperty(exports, 'ANALYSIS_STATUSES', { enumerable: true, get: () => ANALYSIS_STATUSES });
  Object.defineProperty(exports, 'REVIEW_STATUSES', { enumerable: true, get: () => REVIEW_STATUSES });
  Object.defineProperty(exports, 'PIPELINE_STEPS', { enumerable: true, get: () => PIPELINE_STEPS });
  Object.defineProperty(exports, 'DEPLOYMENT_VALIDATION_CHECKLIST', { enumerable: true, get: () => DEPLOYMENT_VALIDATION_CHECKLIST });
  Object.defineProperty(exports, 'INITIAL_USERS', { enumerable: true, get: () => INITIAL_USERS });
  Object.defineProperty(exports, 'INITIAL_SESSIONS', { enumerable: true, get: () => INITIAL_SESSIONS });
  Object.defineProperty(exports, 'INITIAL_MODEL_VERSIONS', { enumerable: true, get: () => INITIAL_MODEL_VERSIONS });
  Object.defineProperty(exports, 'INITIAL_CASES', { enumerable: true, get: () => INITIAL_CASES });
  Object.defineProperty(exports, 'INITIAL_AUDIT_LOG', { enumerable: true, get: () => INITIAL_AUDIT_LOG });
  Object.defineProperty(exports, 'EVALUATION_RESULTS', { enumerable: true, get: () => EVALUATION_RESULTS });

  };
  __modules['./mriViewer.js'] = function (exports, __req, module) {
// Interactive 2D/3D Multi-Slice Brain MRI & Segmentation Mask Viewer
// Renders real skull-stripped UCSF-PDGM MRI scans (T1, T1c, T2) + 3-compartment BraTS tumor masks (1, 2, 4).
// Also supports reading basic NIfTI (.nii / .nii.gz) header dimensions and voxel spacing in browser.

const { REAL_MRI_CASES } = __req('./realMriData.js');

async function inspectNiftiFile(file) {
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

function renderMRISliceToCanvas(canvas, options) {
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

function createMRIViewerComponent(container, initialConfig = {}) {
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

  Object.defineProperty(exports, 'inspectNiftiFile', { enumerable: true, get: () => inspectNiftiFile });
  Object.defineProperty(exports, 'renderMRISliceToCanvas', { enumerable: true, get: () => renderMRISliceToCanvas });
  Object.defineProperty(exports, 'createMRIViewerComponent', { enumerable: true, get: () => createMRIViewerComponent });

  };
  __modules['./realMriData.js'] = function (exports, __req, module) {
// Real skull-stripped UCSF-PDGM MRI slices & 3-compartment tumor masks extracted from data/qc/
const REAL_MRI_CASES = {
  "1": {
    "sourceId": "UCSF-PDGM-0356 (Grade 4, Axial s106)",
    "T1": "data:image/jpeg;base64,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",
    "T1c": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooALHABJ9BXa+IPgl8QvCiq2s+CPEOmKVD5utMmTAPrlePxriiCpwQQfQ0UUUUUUUUUUUUUUUUUUUUUUUAFiABkngAV6bof7PPi2902z1bWbM+FtDuzth1DV1MSy/7iY3N+WK3/AAz8EvCa+JIx4m8XTWfh2KTbPdw2ZRpFx1jL8Z+orvPhp+yt4C+NKeK9M8JePzF4jtpGOhx6sqwwXq7ztRzjKsUwMgYzntX1d8Af2e/BP7AmnSeP/Hur23iD4lz27RaVaWSborDcm2QRk/ecgsC+AApwPvHOdc/8FEPHdrqV9cDT7G+t7g/LBfDcI19AAMV534o+M1p8adRtrrxV4S8P6pBbvmSzWySJyDxhXUA15z8QvgV8P/FUT3Hh7Tr3wfdN8yqJftNr9D3FfPfjX4P+IvBckkk1ob3T1ywvrT95EV9SR938a4ggqcEEH0NFFFFFFFFFFFFFFFFFFWdM0y61i+hs7KF7i5mbakaDJJr2PTv2fk0+C2l1W8a8ncgvbWfCp7FznP4Cu6t/hsvg22Op6PBDo10q5jmZBOcjvl8/piuy8PaRfeObS3m8Q6vdaveQ/N5t1MzhSe6g8L9BR4i8HeG/srLfzJcxhTiNhkV5/wDAPwfrHhT4z6bqMVuyaassjo+7HyL8y5/IV2/x5+J2qeOfG+o6pfyGV4z5USE/Kij0Hb/69eL3WoXd5MZGdgV6gdK14ba3uRBePPJFcwAtGVcgnIwQfWu68B+I5ry3a3u5HkiX5hzgle4JrqNH0s29he3trezQtGxDKjYBX3HQ1574p8B6J49eQXMMWn38h/d6hbx7MN6yKOGHv1GK+c/EXh698LatPp1/F5c8TYyPuuOzKe4NZtFFFFFFFFFFFFFFFWNPsJtUvYrWBS8shwB6epPsOtfTXw307S/BXhuRLOyWa4kI+06m8f76QH+FM8omR9T39K7rSPFhAhitdKE0RPy7x8x9663xLoE+saKXKhSi/cA9a5zwHaNBYX9ghImAJz3PtVHwf4IWG9uTeyzXcjylh5vRRnpR4yS/j1K0j8Pgo0Mg85ycfKOoH1rgdTt5b+aX7T/y1OWIHeucvNJfTJipG4dct0xTFHmRhBhcngg12vhKzaByMjcUC9etel6baS6be28Ui+baXaBQMcEGsnxH4G1PS7zNqPOtckjb1we1YfiL4a6f470uLT9dH9nXQBFrqKrueA9t69WT1HX0r5Q8T+HL7wjr99o+ox+VeWcpikA5U46Mp7qRgg9wQazKKKKKKKKKKKKKKms7SbULuG2t0Mk8ziNEHVmJwBX0h8Pvg62hpFEES8v5GzNcKuVA7KpPb+deuab8Mr2DUQ8ig25ADLngnBq3YaFc+FnnvHtHdskKuM4HrXb6NcQaxp+dwBZcbSeay9D8D3mm6+87ri0OcN65rbvtEW2hllihZpHHBUVy0ekz6bDAZYN0s0xwWHPPSvKr3RLhdVuFkGDGx47EZNR63YqII90AY9Mg5zXMtpkcMwcxZ5z04rodLnhjEanEcg5B64r1Pwx42jSCC0uwpUcRznt6Z/xqt8StZ1Cwu4pLeXy4GjyMc7jnmuH0ie51a9wzPLMzfxV5R+0r4SurG60nWZNzq0Rs5WYcqyklAT3+U7R7R14hRRRRRRRRRRRRRXovwh0rD6pryyWrXGmmCOC2uH2mRpZApK+pC7uD657V7B4hu/HNndiTTRbS6Z/AuGRyO+SPxrvfAHi/XRLFBeqY03qhikfeSG6lT7EfrXf+Ml1W2sovsm9LdxiTafmFQ+DvC17FJHeSzLFFjKqMkmvS7WL5FKne/Qlj1qn4me+tNPdrWHzZeuOwrz2bUNVs7m0lvfm3Sg4Y8r71wHiPWvM1y8ZYjINxwEXrVW10G51l445VdWlPysOAvpXcan+zF4lh0JdS01GvrUrvYIhDD6eteRavbXehXclvc28kMiDDB0xT7LU3lOCWAOAMnjFekaJAvi3QZNOu5CJ7choZDyRngf4flWno3w9OmX0d5e6lDEYSMkDBbHQn1Ncl8cbe28ReA/EkYlzDFCLhHQclkIP/ANY18SUUUUUUUUUUUUUV9X/Ar4bWlx4Fso760V7u7ka5AlTn/YwfooI/3q6DS/F994N8Ry6Tq1mZLZnxbSldyuO6t/dIOa9l0n+ydTtrfUBaxQtnAO3jd6V1DxtcRFdnmDp8w4qxYxQWcDLwHP8AD1H5VagmWFR5a53Nxx3rhfFvijVbbUjbQlRGp6dDj3rjtd13Ubkx+ZavMxbBdVGF96nsvAmoapChsbbdNOcseK9c+H37MPj2fW9NlksYp7VnVmfeBsXPOc16H+1P+1p4o+BOsr4O0DR7HTIY7VAt1cwlxICuCVA4655rwdvHGi/tNeCtWi1bS7XS/HGlxC5hls1Cpexj72R/e718/tZvZSiKZMAHjivQfh7MINYI3Al4sL7nik124fV9cMU0siszGMxxKT5fYNjvVjX/AANc3/w61KF91tLe20sQDDlfkG0keh4/Ovgdl2sQeoOKSiiiiiiiiiiitPwtph1rxLpdgOPtN1HFnGerAV9w2Xic+FJobM2ptIbcrDG0qfKVHT6DpXqUFvovipEumsYp7hzyxTpXQ2Wiw2kCRCJIoQc+UB0PsKdc3UEbNBHkKo5PrWdc3EFkN0jBVzzk/pWxY3aFUlGCgHQc1y2u+D9Q1HWXuYDGqv8A3j2pviTw4bO0soTGGmPUjjAr6r/Z9+DFnL4M0/XL6VRuRnGRkLjvW38aP2k/DXwd8MzWOnSJqWtGEpEsBwqEj7zMPT0r8ufiZ40m+IniX+0r2a7nuSm2SWa4aUkj3YnA9q6D9m3WLLR/jHosc8P2uK732rKq8gOhX+tR/ELTkstcmSJBtikb+dO8HXOdbtj5ZJAOVPfg16pFv0zT1vvse68kISKNEBZnPQe9czpepXWpXkL3c0ivK2JCzFhnOAMdvu18KfE7w+fCvxD8R6SQo+yX80Y2HI27jjH4YrmaKKKKKKKKKKK9F/Z9k06D4qaVPqjRR29uk1wJZyQiNHGzgnHX7pAHqRX3v4fi8NeKNFk1TULeV7KNPMMo5Vx1HB+lYl/8ZvDnhu5jtLCzmXsgZTj88Yq/pXxMv/E2qwxQWolt24Y/3R9a7i7cRwDMCtu6nsKwZNOhuSxlJdc52k1v6Xp0VzErR70CjG8HHP0rctA8kh3jGOAQa4/xNcXE+rrb+Zu2g4GOTX238Com1f4MWtmw8tgrwZBxmvhn9qTwLf8Ah/U2u5onitbhmWMhvlJzz+NfN/h/wTrvjHVRo+g6ZcapfyHCw2kRZm98V9OfDD9lTWvgLLH4/wDGq2sEttA8lnppfe4lK8M2OmM9K8I8R30mt65cTsAPMlL4B9Tn8q6v4e6CTdSX7p0HlxEjJLHuD9P516dd6QusRwJHdSW7RHcksbjMb9qwtR8N2nh60t9JhkM927CR7hl5xnivzp+Jc5ufiF4kkMjSltQm+djkn5yK5qiiiiiiiiiiivZ/2R9EHib4x22lRwQTXlzY3bQG52iNBHC0spJPT9zHKB7kDvX1ldePdOn8MC102WBrNmwXj6ccYOPrXK2EUWq3yoqx3AdwCFHIFeo+FPDEWhTT+QJFSTHzFemOcD863tTuGS22kE5GCRXOy3txHPFFGAwPV8V6H4SJNtywIx8wxxWvFHbCSQFcA8hs1zkkMFx4muygyLa1aR9y8dq9t+Bfxoh8PRf2VeI4tGbIOOh7kVvfHLwx8K/ijpdvFr3i1NMhhcyjynyQT14xxXm/g7XPg5+zXZ6jf+CLm48R+IbuLyVuZslVXOeMgY/DrXz58Wfjzr/jy6uY728kkjkzhW4UD0A7V5voOgNql9FHGvzysARivX77RfsWjCys8RPs8tXJxk+tcP8AD+2vl8StbvPJJCrbpACdpwa7fxhI7SW2oWdzHuhB3TAggEAEg1+YviDUDq2vajekY+0XEkuMerE1QooooooooooorZ8JXUtlrSXEMrwyRxyMHRiCMIe4r7T/AGfr/Qr3wlAhgimadgWiK5bP8VezX+i6B4emW4t7QQS4DGVz046YrL03xvDqesC0iuF2j0Oa3dYVWiUqNo67h61gNbrcXAHJ28jB4Fei+Eok+zMNzZ25C54q85ZI3Zc+x7j2rh59XlivL5t7I0uIpCTjI64/QVgeKNcubKw32ztG4H3geR9K8W1TxtqLXLLd3czkHhixP6Vt6VrV/fWxBdmGOCx6fSrekeFb3V3LBWALfNJJkivVPC3heHw3aecT507DlyOR9KsazeR2luZZ0CQjlmJ7VyF/4ktkRLHRoiPtDfvJB9589s1Y8NaT9sXVtOv5XtLMWV1dFwuRuSNiF9icda/Neb/Wv/vGm0UUUUUUUUUUV7J+yloWh+Jfii2m69DbzWs9jKIxPIEO8Mh+TJ5JUMMDsWr7Vt/+ER8ES/2d4Q0YXd84J81FAigOD95vr6Vzd94D8SeLY2OvanNIkpJdLT5I1OenrXV+EPhpp3heON1jw6dHPJ6dya39TKSDavUDlPWsNCN/yLg9Ce1dh4Sm3QTAEMR1xziptUvDEkqKkkZxw+eDXAR3sOv3uyKVmlQsZEyMbs4HFZnia0eSF0DEsmVYdNo9a8wvvD2Zgzp5qsc89fyrvPCnhVTbRzzxeVCB8sfQt/8AWrtrflPKVFjVRjKHpWusm23XG1wOxNZmoxQasr20zqY5V2uFOQtY+keHm8OalEtvaLdQk481uSP8iuM/aS8djwd8O/EDwb7a4u0XTbd42w29/v8AI/2Uk6etfn4Tk5PJoooooooooooorqvhSJ5PiR4bt7eR4nur+G1LRj5tsjBGA+oYj8a/UHwJ4LsNK04W8UeTb9Ae5Gck/pWV4p+JWnaXctBboHySrY4UVw/ib426VDapYzTJHdsyooR+WyfatbRPEsGq2TPsYNGvOepq2s/ykgnBrq/C8iW6OVXbuHarniW426LMjAAEcHHNePfB+0n/AOEn1R5Yi6NcEo27k/8A1q9s8XeA7LUbOGbDQ3DL8zJ/IivO5/CttpkwKETyZ4ZxWlsEUC5G44zUCW7MzHnf0zVq902S7t1ijyrjjcen0riPEWman4Vja6il86ckOsZb5T3wP1re8E+JJNWsB5rhZimQjcHPWvlX9sDX7+O50PQLi48yNvN1Jox23Hylz/37c/jXzhRRRRRRRRRRRRV7Qtau/Dmt2GrafMba+sbiO5t5lAJSRGDKwByDggHmvsOL9r576xS00rS7+8e5AEkgG3DEdSB3z2HFeXa2/iTWdZOoa/qDWUk7t5NpE5UDPQE13ngr4dmVreYwB7nOS8nzMffNe6x6G+maQIlISTaC8gXmksYWmwkhwAePU12vh8rEmCSHBxgCpvGiyva2yNEREvLmsz4d6NanXLlrFRHErAr3IPUg16h4vguHtIPlMG0ctjhq8zv7FjPukAJ/hAPSq93exWrEsN7BQADzzXPTeNzpJIki86R87VGBgU/TviJZuC95buDns1ak/iTw94liWF5CZCflRht/WsDxLoyWunSy6fuW62nY5GNrdvrXxN+0ql/bfFGWz1G5+1XVtptgrN3Ba1jkIPvmQn8a8tooooooooooooor7D/Zb8BI/gOXULiOCeW7l/d+W6yFFAwM4Jwc9R1Hes/4mfCTxL488ToLJktLSNsEMG3qw716d8O/g9rvh/TY4rvW2lKvv3zEZA6YFen3BMloY0YSMFxvI61lMkkSqGPzg9QO1db4Yj3SIxxyOU/rW/4oKQ6NMz7JEKED1Brm/g9LHb3135l1C4kO8MD93nofevTvFFwt5p3MmAOEw2c15xqcXHByoGK5m+2Ih5IYnjdXEXv9m6vqRjM2Jk+U56VPfW3h6Boo555I5FHzGMdawtZ8O24K3uk6jIY2KmWMYywByB7dTWjp3xY0XUEj0e5vBbXlsjPOJ1KmKNRl3bPG0KCc57V8LePvFUvjfxprWuyls3108qK5yUjzhE/4CoVfwrAooooooooooooor3v4B/He68DaYNFitftEm8tEF4wDyxJz2xXseq/FTxNqFv8AarXTbuaRgGYFdqn6GjwxeePvFd15c1m1jbOAVbJY575r3jSNEk03SUiuZjJOq/rWfcxM8gOMEnrWpY6lb6MA1xOsIbgbzjmrPinUft3h1xbyI4K79ytkGvEvBvi2+06/1CE5WeCdt79mU8ivXPB/i+fVPPhLk5Geeeat3pnm4UkHPU9KxNRswwbeAwA5b0NeR3E76T4hkCxB0Z8eZnpWwl5Ya9eeQYAkg4LgdTUOteE9S0C1uDYxtNPcFZIVkbCKQCOvpzn8K+dfjHea9oPh9rfWrSCPUNbmO64UKSLeIg7BkEgF9p3Ag/LjkE14jRRRRRRRRRRRRRRWh4e1FNI17T72QOYoJ0kkWP7zIGG4DPqMj8a/SP4cX6atBFG8cE8aru+6DkGvT9NjTayxWKwIDkEDGKxPGWsw6Fp7yyYLDoa5qx1aLWLBbm3bcCOveuL+Kc7JY20jhlVW5Ydqd4d1FW0WSA3W0suVCnOal8G+B7a8lupo53mlun3SO45z6Y9BXqXhvwUNBEkoQLuXC8VZ1YYhZQvP8q5m7U3EewAgDgsK8/1rwlePdSPDC0kTNnIGcjuKpxW+q6VtmOm7dp+XKdq66DxRNf6dHbX221LIXZpRjyoxncx9AADXwf8AGv4hf8LG8d3l9AxGlwf6PYoc4ES9Gwehb7x+tcHRRRRRRRRRRRRRRRX0z+zn8Vb1NMTSsyfaLMqiS9in8IP06flX2N4Y8YmTRxdajMkYBwFzy30rE8cz2mu6RPOz7Ydvy5NcP8Jb9rqG8jQk26OQrHofpXY+KNBGp6ROpQyYGQCOK8GuL7VfDdzco1uTZjJSVQSV9sV7d8OJJtGg0uC5i/e3Fuk4kI+9v+b8K9Y1PUJmsYwoUr0465rAvHkaEb84PGRVUWayht5wo+8ccZqndP5FhPJBOsKqCQzDpivOR4v1Y30sbJJew84KpkV5X+0L41HhT4azWsVx9l8Q+Jp/JksySZIbCMHcx/u+Y5CgdwrV8iUUUUUUUUUUUUUUUUVv+BPEcnhfxPZXykhFcLIM4yp619haEt14ptop7m8+x2K/Pw3Ydx9RXS+Oku/EHhS2tfD83nW+PLeZPvDjk15xoDat8PTZW7XL+RG4VtzckH1r6e8PXSXmlRTuQ0bqGJJ6CuV8SX2h3Cy/Z4lEqn5uOtUtH+I0V1Z/2j9liby0EKH/AHPlBFdj4Y8WS+IbVlmKhxggKMcV0N5CkcQdmDEjp6V5r8StVvbCGE2c8iRoct5fANY+lfFVILVQ8KTyfdcN/UVi+K/jBa2suCIIIwGZvJVQEUDJLV8VfEjxpd+PvF99q93Iz722RK38Ea8KB6cVzFFFFFFFFFFFFFFFFFFejeF/iRrF5Z6Z4f8At/2G3iPlmQNjzUyMLyOCAT3GRjv1+j38f6d8L/BGEufmYfKC2WkPoBXIaDonir4oa1b3t4ptNODCVLcfeYHu5r6n0Kw8nTobASIypFtL54zXj/xF+GWrwrdPDqssCSA+W9uQRn0Ncz8P/DviOCOfTroo9vEwVQj5IbGSD/P8a9o8GeFNS027W7vD5S42hPXiuhn8TLJqyWVuROqfePvWT4v1jSVJ0y/DRvINyyDkA14Z4xsovCcpngJulunESJHy5LHAwK+dviF4kW3nutGspBL++L3d0r7tz/8APNf9lenuRXA0UUUUUUUUUUUUUUUUUUA4ORwa19P1yV9Rsm1GWW6tYpEJR2zhQRkDPtX0iv7ROm6dYxafpQkdpAFDIhXk8AHNbnhP4zroYvLXWbn7HeOu4JI2Tg9KyNR+O1rfRSWFrdyT3LuI4lZTySccV2kvxLgs/FZt9Ks5XtIIYopGRckzhf3hP417DL4wZPCDX86GJhGevB6da8J+E/xE/wCEg8aatdbyluJMxhzzjpUfxo+JtpaXk0RdWugpw2cBa+cNV+KurXccyrcyNM4KLOzcxqeu30PbNcNRRRRRRRRRRRRRRRRRRRRRT45niYMjlSOmDWlH4juvMLzYuWPeX5v/AK9bfgzx7B4b8X6TrGoaSmrWtlcpPJZCXyfNCnO3ftOPyNfW3h7xV4Wv/HWpX3g7Or6HrRXU7eEqBcWZfdugnTJ2urK44JBADAkEE4X7RXxbvNC0ZtKeKKyuJkAWDzB5oQ5+baOg4PNfK2leN9T0KeSXT5TA79Wyc1U13xPqPiObzL6cynOce/HJPU9O/wCGKyqKKKKKKKKKKKKKKKKKKKKKKKKKVXZDlWK/Q4oZ2c5Zix9Sc0lFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFf/2Q==",
    "T2": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooALHABJ9BUslpNCSHjZWHBHcVEQVOCCD6GiiiiiiiiiiiiiiiiiiiiiiigDJwOTXd/C74IeMfjFqE1p4W0ebUWgAaeRcBIVPQuT0FfQ13/AME2/G622nHRr628U6lcW7PcaZp2Fe2l/hVnY4xnqeOlcf8AHf8AYo8afArQ9Il1bR7pr6eOSS8eFxNBGQ3yqhUfNgEZOT+FeYfD3Rdb0DxTp2oWmmzPcQyZCSKV3ZGCMdcc/jX0Pqfwhm+Ic63erSw2rMAXhtoRkD0BxxWdqvgjwHCk+gXHhqC3usbRqaTOsg4yCF3YPBHWvJ9W+BqSlhpeoLIQOFnXaSfqOP0rz7xF4F1vww2b/T54Ij92VkOxh7N0NYBBU4IIPoaKKKKKKKKKKKKKKKKKKt6TpN5ruo29hYW73V3O4SOKMZLGvbfC/wCznpiabJdeKfEMllcj7lhYWomZj/tSFgq/k1eyfArwt8MvBfiO2i1PwLB44hkmQSy6ldSRzIM4/diMhMjPdSTjrXZ/ET4i6p4b8ba7a6BYW/hPT5HEK2GmQJbs0CnMSyMBukI65Zjyag+G/wAXfippuqLH4a1O6tpN29wNn7wDkhmYYx9TX1d+0Z+0R4N+IvwC1Cw07xJbN4s0+O1uJrFrd3SeThZolk27Tjcxyp/hFfNHwH+GuneIDcatq8ZYqxCRA4xXt9xpel6TbCC0tYIYwuBtUEn6mvCPHnwdg8R+MbPULdmjhHyyCMhdoJ5z69TXA+PvCUXg7xabKwm+0W5UOryJnb6jGeaydR1c3app17FHPFjASQZX8AeK4jxh8HdG1izZtOt/sN/1QRE7GPpt/wAK+ftU0q60a+ltLyF4J4ztZHGCDVSiiiiiiiiiiiiiiitLw54d1DxZrlnpGl273V9dyCKKJO5Pc+gHcnpX114L+BVv8Lr4W8F3bapq8kXlzXySAQxtwHSNjwQMgFu/0rR8VeFI9ILR3t3ALqMf6qGYP/I4rltG1IaXexyxOwkBDg9wwORW58S/EV3r3jFdeuiu+8SKXgfKNqheP++T+dafxg+L95491qK6toIdH0+O1jt0s7NBGh2qAScdc9a7X9njWfCfhvR9f1Hxq01xdT6ZPbaVZxwlwZ3UqsjHoqr0z6nPat7wleT6F4DlvrdwJ95dU9QOtb9l41i13SoJ0b52GGH9096bDqDfOxOQCeteH/FrVll8VIIyVYRbT7nmvOZdRW/tZFb5bmE9e/HStDTvFELxx/aQolTgP61znj3wjYeNLaRoSDfxruWccA+xNfPd7Zy2F1LbzIUljYqynsahoooooooooooooqaztJb+6itoEMk0rBEUdya+lPBeg6T8MvB7xBhceIr45u7kD7kWOIkPUAnqe9aC+J/PsoYYXYFX3EN0UcZA/IVY1vXH8QXEQeUx+VGEjyBk46VhNcSRzsshBXrxxV3UNaS90q2hYHfBnBz2Jz/P+dZUFwtxMis/yqM4btXdX+qw61rEDWiNBaxW8UMag91QAn8W3Gu80v4hpZeGm0qSAPImdr+xHOaq+C75xNc7AUiZsgHtXXwa0dpBPzDiuS8W+G7TxF80mVlPKuvUV5PrfgeXw+zzSMbi2x98DBH1rM0NLa5WZHTBVgUJOfpW3cldGtcuikuMjHTFeS/HC3j1C9sNat7S3tklhEMzQLt8x16Mw9SMflXl1FFFFFFFFFFFFFe+/sofD/TfEr+Otf1iG9az0PRmeCa2ty6R3EjqELP/AAkgOBwc5PTFfQFoPgnf2RFy3iaDUFjCu5WJ1L45IX0z75rzzxDoWg28X2nSL97mFCN5eIxMCSeCpPPAzkcc1naZFZtck3ZdRgsjKBlsDgc1W1PU7bVIktYLRbeWIljJnlhgcE96yJjtULncoHal077M+oxG5YxQH7zY6ivR/CieGr29Rrm5ls7SEeaSV3ecV5EfH3d2MZ5xVjTtNsb+6vtQvL1LG2zu2uwGATwKtReLdHZvs+m3SSY6nnJrUsvEQLeXJlMH73UGtT7Sl4Ay8D1qOe3S6ieGdRJGwKkEZBFeDeJNJm8L+Ibi3Q/uwd0ef4kPT8v6VQn117i2VFgkYDPBOQuetUPElul74O1CCQbdqeapI5yOeD+deH0UUUUUUUUUUUUV9H/Dq/1P4c+Dbe1t72RY7zFzdW0b/I+8Yww74XA5rvvEngDTtW0G08SeHLyFo5oQ11Y+aFltJRwwwT8ynqMdjXBWFjcStdRgGcW43vtOQFJxk/jVW7O+ZQZGj29aiUFNzBd6noTUlzOWtd+TwOB6VsaBp+nf2VLLdtJJeEgRIoBQjvk9q63wvoukX0N19t1WHTDFG00aSIT5rgcICOATz+VdW3gPTXsVedluwMFeeOa4nxX4Nj02eOayKQAMGPbApNKnvb6XybS3a7IG9gDx9MmreneKvs+pm1w8fcqw+6c8iu4W5WVV2tkkZHrXj/xdd11a0kI4MGN3bILf4j865e3u44rBGTarZBO/ow71Bq8/9rWV/bxDCPCwXb0z2FeHMpVip6g4pKKKKKKKKKKKK2fBuk/274r0mwIQrPcor+Y2F25y2T2GAa+nvFHhHSGuruDQNUXUhCmcLlOAOQAeuP6VxAa5t1ZDNt8vGVDfypDqAtBmNpDI4555J96gmuppVHAUkdTya3NF8P3eqQEeWZHxnnoFpmqaVKtr9mhQLKTjOeKr2ep/YdOht5kzLET84Nafh65tb+8C3czW9sTnI6k4OP6VbfxzfwSPa2hkdchIVHO5s+lJeab4z8UQTpe232C0D7WluR+9OP7q+nvWt4fW/wBB1QWUClElX9xJ3U46mi88IXmg6hHPeXEd0symVnYYZZM8j6Guo0K5YxIwOGPGDXHfFdY2msTKQDuboMf3a8z1FbVZfKhP7kDJd/1q7bSQW0SxBVBOMZHQY6+9eNa9BHba1exQtviWVgrYxkZqhRRRRRRRRRRRXdfBTw9P4o+Ilhp1nDJPevHM8EceBlljZjkkjACqxz7V6Fem7sNWaBJlWdiVAUj5e3UVvJ8O9VNh54uLSbdyUju42k/753Z/SqF7oCaPEyXW6K6QZMb/AHsnnkdqgsY/PcMVdu2SMV1Cand26COFkhVk2fKOo96yL7VpbACIlJy+SwHOK53VpnRlViMN8w5rb0HTWuLZJFBJIJbg4AHv+NegfDWw0HSPHenXetSpa2rK5jlnIEZl/hBPb2r0Hxj408Kf24ulQaxDLqUg+VUO5eegJHGa53UriDTTEZYfJljf/Wv0b6Vz+uXk+qO9zMnOAERegFbOjp5NgjMGT5ep9a8i+ImtHVtdcI26O3Hl5B6nuf8APpXGPeeQS+MgjGGHWrFgZtVv2nbAPQDPU15brORqt3nr5hz+dU6KKKKKKKKKKK9D+BzW83i24sDaS3Wo6jaNaae0KgmKcuh3H2KK6nH9/wBM16bD4T1bTb+aG80yaG6jyGiZcEDvS32mzaYrvdQtbz4+QEYJB71auZVbyruZluZnQKBJ8xHGAT+AqCBd91uycjnB6Dit60sbebTJZmG+VDnbnqK5DWFVbrpsz0A9KxdVll89dx3RjG3dXQaLeahb2UogyYHAEm3pjPH6ivXLvwzFr/h6386GM/ulyhAwawo/Bllo91BdR2UaTw8xuV3fzp+ratLrN1Gb0K5jOQAMLn1rRtFFwhZ33bsYGelZ3jrxFHomiNHGwW7nG1FB5Hqa8QeV433Mdxzkg81a1e6iOn+dIAGIwoFUtFmWzw9xD5qffMbdGWvLtRmW4v7iREESNIxVB0UZ4FV6KKKKKKKKKKK9q/Y2hNx+0V4YRSgfy7wqZBkBhaTEfrXofxNsdV07xbf3F5I6SvIW8x5uT9OelcU897qV0glme4kwAq4LEKOgrZbQtS06GG81Kyns7efiEzoU3EegPPvVrT3jUyFyAWOMY61aj1mbSxIYdpDDG1uQfeuS1ST7TqMWWZQxOeeBVHUQIygd2AXAIxwa7rR4kttLtJS6mK7cRkqpwmDyCemeQcehr3aPTUgtI41clAAFI6EAVZPhkXyKSokU8dMVwmvaJY6dfTM48pU6hj2/GuJ8SfEaK3VrfS4xKQMb2XCj16da891DUZ76Xzrt2mlcdT6f0qtLAssPy4DScAGqjabIjGS9wyRj5V7VJqM0dxoV5cJKsckUJ2qc5bPHBryGb/Wv/vGm0UUUUUUUUUUV33wY1SfSfEd/NZyeTetYSRwyL/rASybtnfOzd05xmvSo9AW5lbUfEuoTBsAxWjkvNLyM5/ujGeta8XxIbQtUuH8N2FtpUDZCb08yVV/3j3rLudc1bxbeebfXVxfyLyN2Xx9B2q9akgqrnbjsw70l1CZ3VQCoP8QrO1OxaO7hMh4QEg9M8VJfaLBq2mWTJeBnkOwxBMOjE9D6j0NdJ4m8H658P/CWhaZq0yJa3O7VrfAG51cCPOfT5K9K8D+OLDVdHt2ilBlVVikjHJU9OldHqPjzTtKsJjJOIwuUUA/MT7CvAPGfjG48T6kwMjR22TgMevuaxZNPQBe5IyMGsi+g8u6csQEAx9KrSXa+UFc7QpyGPY1XmvV1AN5jn04rG8RXC2fh19h4kYKD/n6V56Tk5PJoooooooooooorqPhfrV/oHxB0K8025NpeC6WJZQAcK/yMOfVWI/GvTNYupdTu555pHknkYk7T8xbNWrDwpe3VrHL5E+HOAVQ816h8OPgt40u5bnV9OsmtrK0gaSWe+IjjKj0z1PPQVz+oaY0OvvayzJJOrlS6nKk/4VXiQxycDLlvvEcVR1nbLMzEknpz/SszRtlreLN5gbZggDnHNezftNalZ6kvw9sxkz6f4Qs4pSeMF3llGffDCvCdBWa1unmgleCRejIcZreie41K686+mkkHcuf5VAZjNPMRCFXO0fWi4j8uAlJMsfXpWVqkqtZJ8xyOSvfP1qtZ39vrGo2drfqtvagrC8kcY3Kv94/3qp6/pKaTqN1BZSrdRxOQJo+Qw7GuR+IWqw3FtpdlFbLDNArtNKp/1m4/LkewA/OuLooooooooooooqxp19Lpl/bXkDbJoJFlRsA4IOQcHg/jX15ofg7wjrmh2HjJvEv2bS7l/MFpNbeXO2Gw6cEjIIIyMg17dofj3TdS8LXbeGtLMWh6aVZ7y4iDSbsYO324ye9eS+Kfi/eeIRcWk97esoUpEu/bF9cfTNcv4bv0h1aOae2S7fn5JHIB/GpdQkW4mkkTO3JPC5rm7qD7TchGcxnBIkbgflXP6VeebfzRQzYRmI3Mgz7cV0Hj/XLi4vFF5JLc3JijRJJsF1RUAUHHoK53w5L5srxHO4fNlxiuvtZAsXlNGhBB+cHr+FU7S1AvPLiLNhgWByM1p3lla61eLa2qLAehO/OD6+lc3qvhiSHeUmD4PU8j9K5aSxvLOR5GiZlH8aqcCrOmN5U0UysroW+aM9/Yiua+OWqabq/xO1ifRrUWWlKY4ra3AxsRY1X8yQT+NcHRRRRRRRRRRRRRXsPha4uU8H6dE7RkRKyxKsgcYZy2Tg8H5unUV9FeBvjbpfwx+GLaPp+nJe6hMmZZblh5RJ5Py9a848TfE668Z3Alm0+yt5yqoBZwBBxkZx70zw1e28U4F3F58p3ArnAyelbMt6giO2ERIPlwvI+tcb4qvwUVQ3lkDGema5jS90l9EqLubJJkU9hXW/EK8LalFM1ituxghUoG3gtsX5s9s9SO1c/okjDUo228tnIro2RprtWO4sfuhRgCtdtO3xyz5Mnl4DonXBqhqNtcWVuWhjPkv33c49KwWtb68mY2su1e0ZPNP8PeKdT8PyzW15Et3p8u5JIpE3bSV27l9GFbS/Ci9GkXXiu1uLe40CCFp5LxpVVVA/hI67u23Gc183ahdtfXs9w/LSuWP41BRRRRRRRRRRRRRXvPwDh8M+NtO/4R/WNUn0vVoGP2WKGAEXcZyW+Ynhl+YnP8P0NewWngn4Z6bfyWmo+I728SFS26zt1+YjtuPFN13V/hnpmmwxeG9K1i6v2V1eXUbpVjH91gqDnvwTXnUF2txfGbHl5JPTjitWSSRCrcbSAMKeK53VNPl1lp2jjLiI9AeeeprL8O2kWl6kUkDuobDK3GQa99+LGk6T4i0DwH4rtLSSFtZ0kRXNpFCojS4gYxF93Vi4UH2ryTxD4fOkNbzCM290x4VgPlGPSprNPPXzDKocjjjGKmIuDayFLl45eRuU4DDuK7TRtG0Pxb4NS3ur19M1O23FZXQvHMDj5SOx9DXlviPRv7OuE8i8WVXU/c4KEHGD6Gm+HPEtvLJZ2mvRS3+n229cK22bDEH7/fGOM9M1b/AGgvHvh+L4feHvDPg+0n0yyu2a91GGebzHZ84QMcc9z+Ar51oooooooooooooorT8M6omi+IdOvZZJ44Ip1MxtTiQxZxIq8jkqWGCcHNe4+IdCnsbgRyyGKZWKPIGypIOCRjqD1HsRVCRlgKokxlI6tg49xWvplo+p3UUSlljYfLgj9asTi4tria1MRYo/Jxxjsa6r4SaedW8R6hZq8S3dxa3EVtDNgCWQxNtUZ43Zxj3xXIx2su5TNCRLGpScMhDKw4OfSu28ZfEq9a5021do7bTtPtIorWzt4ykUfyZJAPckkk981wd94sj8QyJ58hdzJ8sgOQPY1ZsXUznZICpwqhuOa1ptsiGPYRt4yBxnuRU2l3lnYaZeWV3eTwpOh2OgDbWx1rm2j0m+H2dLl5JEO0uFwSfXFVbzwSYLZ9RtpWutOgRnmn2MghwMkPu6H6deK8R8RazJrmpyXD8L91FB4VR0FZlFFFFFFFFFFFFFFFe/8Aw41ceNfAwhkBOo6N5dtMW/5awHIjcehUAIfYLRNp0wu5raGHOT98881o+H7W4guE2R+ZcfdCp1Ldh+eK6f4jaE3hfxEbZmAvzDEZI16RuVBZT7gkiuZt3lh1BZJJhCcj94pwVORg59jzX0LoHgjQPiWdK1KHXrHTPESOq31pdyqtvf4/iyT1bvXjnxm0CSPxpqdrJvZkmZWWRgVj2nbtQjqmMYrz7TbOaC52+QrBT2ORjPaugkMcjKEYgg/MrDkU66DRfvN7FCQFwc8etUL1XstWiQgTIwDqQflx9a7N9A0ibwybrUL1LK/E4SCO1j3syYBLNjoM8CuO+P3i2Hwt4R0XwZoetSajBdIdR1GYLsDM2BHHjqNoU59SRXzxRRRRRRRRRRRRRRRRXXfCvxf/AMIZ4ys7uU/6BOfs14mM7oXIDdu3Ue4FfTOsWraRqt5p+kxi9MshhgutuTNGQCrqB0yCDketZPhfUbz4c+MEu7qDbqVm4miEy71SQcgsh+9/umu3utduficPEt1qNnFPq0w+3C7hh2lSWO8FegB4PHSvIry2a9E0EcZ8wAABu9C+FtehhjZra4mjJwoSMnn06V3HiHwbPD48t9AcTR3U0UDzJd4VlLxKzZ9hnFYnirw/F4Q1Zktbo55QPnevTkj0rmLa4D3GHYqGPDZ6iu/+Ht9ptr4hSPVYIZtNm/cTF1z5KsMCUAf3Tz9M10+u/ARrDV0t7jVLTypRvtJhJ+6lUngr3rq9B/ZY1HR/BXiXxX4tePQvDGhWZuzds297g/wIgPcnvXwH4q1t/EGvXd62QjuRGjfwqOAPyxWTRRRRRRRRRRRRRRRRRX1p+y58dbW+0m48C6za2EOtrYSx6Brc5xK8oK+XaHIxuI37GJHIVOSwrt/AHwj1f4m+MZ93mLHCDJfX94pVYgOWZie/tXTeMfib4f8ACHha58OeAtLjP2xTDfa5cjM10oOAEH8CnH4186aqksWnFvKmh1Jp87M4G3HGDXofw/8A2iPEPhf+ztJPlfZ4LhPMF7bBzt3cjI746V33xln8P3N3oHi68OpHxJqKPvLSRIJ7VT8khUElcnKjIBIHSvLfF3iyw8QJFbwWi2kUSbc9Wbnue5rlv+EXuEs0vHR1jnBaB2GN6g4yPUZ4rrvBfw617xDYXuo6UhnmsI/NmhRSWZM4OB3x7V7n8Ifh/e/tByjwXqzNp8llavd2+sqhAsFTBKy+inpnjmvBf22v2q5/iNqNr8OfCmqSTeA/DKCyW6jYr/akqHDTN6rkHb7c18mUUUUUUUUUUUUUUUUUUUAkEEHBHevfPBH7YvxGtHj0XXvFEuoeHLu3GnXAuolZoIjhfNDqodnUc5JJYZBzmvsj4afs7aTr+lL4ovtd0vVfD8amZho06ziREYqxUg9AykceldJ4t+C3gXx7qenah4SuLey0mVFRrW+YJPE44Ysp5weua63Q/wBlL4caRqcV/qtxZ67DawPczxwMVXcFOB781heIfDnwgHgzQNS8aLNYeJprKSY/ISpjLfu1UegUAfjXx+6ab4m8WzWOiabLHbT3IgtWkHLEthePcmvr79sr4O2nwb+CXwysbGxa9k0sNY3d+FBJyA2Dj/aLYrqf2TfD3hvwX8N4Pih4x1W28MaDE/krPqEghiZshfmLcEFuAO54r5v/AG1v+CmOnfEzwvq/gH4UabPpejaifJ1PxBcRrDNeRAnMcSLyqNxlmO4gldoBOfzwooooooooooooooooooooore8G+PPEXw91dNU8N6zeaNfKADJaylQ6gg7XXo65AJVgQe4r678If8ABSGwXw5b23j74O6R4u1+2IVNb0vVJNIeRAqjMsaxSK0hYMSy7F+YAIMZND4kf8FJtZ8SeH7jRPCHgbTvBlheRNFdSvfSXtyc42mOTbGF75BVs+or2v4fap4L/ae+DXgzUL/x7oPhbxd4es20jUrPWrryFlQklJkPJ3EKexzg9MV3XhO//Zp/ZbtV8T+KfiLZeLtdsf8ASLPSdIia4d5lV2QIgzliVwryFIwxG4jOa8a+LH/BYbxd4m1q5tvC3w/8LxeFg2IoPFEEt/cTYY7ZH2SRomV2/IA205+dutfLv7Qn7XXxF/aVaztfFF9aWPh6wl86x8OaLbC10+1fy1QsqZZ3PykgyO5UySBdoYivF6KKKKKKKKKKKKKKKKKKKKKKKKKVXZPusR9DQzFjkkk+9JRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRX//2Q==",
    "mask": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAAAAAAbPrZOAAACQ0lEQVR42u3cy3LDIAyFYXTw+7+xRVfpxO7ksiigkf5vk6abcCJsMNhpDQAAAAAAAAAAAAAAAAAA4GsWoA1qrXmVwHr621d/4Oa8a9piYeIuqrEi5c1e4ReBPWuFtaVJm09aRY6jD5+schUWXfr/HAHaMFYOFkEqPKoFXpc4zDE8RrHAq4rMxCP7B1NhAicag+NWWOW6tJQ4sC2NHKnCY0VkRd4MUKbA/s35WtlPWgsS7wvsexJHG5amJw43Ds9OHG/iMXkloIecPl4GKhspK2xm9qLKyhjYWlN7yjwyXzw81qUltemJe4gJpT2+erPf/9uco9iinLT0NCMZ96Z56uthyTIOS3rz1u69b+TaTPt1PoogHxWWeM7ba+bA92bMO4yPiAuUZ897J57edu4JrTziVPea0ka+Lq03RZXnO4a1ZQ6oYENSlb2ls9ideOe6L0C16hsj8Flsf/hkQ7y1fm2YF7jHw0tVuNe7i8dnVTvAikc/V646KVoH7n1qgWOtaa1YU1T8vJ4vcL+9us8bn4549fX0D3lcurJPnoAEu6llet6dx7D76gctW9u4e6g/X7cvmVEfmS8U4gX2VvVRvBfHlqd8uGQs7QAK/HsinqhL63NezzzTsnVnMxXLG6HCtnSwshZt69BzLgD4rrnIUWM1OuoSjxfbavFie0tebDPNi+0eevbf09KeK2MLcduSl9gQd2/1ftdSmxZ6AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACC3H3W+YeH6ExoMAAAAAElFTkSuQmCC"
  },
  "2": {
    "sourceId": "UCSF-PDGM-0281 (Grade 2, Axial s76)",
    "T1": "data:image/jpeg;base64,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",
    "T1c": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooALHABJ9BXe/Dz4H+Lvibepb6RpxVGDH7Rcny4hj379ccV6noH7DPjHWG1CCbU9PtL22BEcQ3SJI2OAXH3RnjODXkfxT+EPiX4Pa5HpviKzELTJ5kFzC2+GYcbtrdypOCOo+hBPHQQSXMyRQxtLK52qiDJJ9AK6TUfhh4s0jRYdXvPD9/BpswBS4aE7SCMj6cetcwRg4PBoooooooooooooooooooooor279nf9mq++Md8l/qMkuneGUfY08ePNuG/uR56e7EYHv2+v9a/ZS8F6E+kWeleHIrSWAB/tLFpZJGz3Ynk+9eu+APAdj4OKzvCgdFyQq89KlstG/sq11m7S7825udxQ5+5npWX4E/Zjh/az+HXiTwj431e505NK17TtRtNS01EM7xqkqzRkOpxvjkZQR0cRsQ4Qo2dpP7MHw0+GGuSWfg3Sna3s/wBw2s6pMLi8umHV921QgJHRFUe1dLr/AIUiutGNvbW4EYBVnHJbPrXxf8df2c9OnvWm06BdPvDli8CYR/qv+GOtfLfiLwbqvhidlvbWRYgSFn2nY/0NYlFFFFFFFFFFFFFFFFFFFex/Bf4BX3jpBrmqW8sfh+Bs7Fysl2R1RPb1Pb69PuL4c/D9xptpJ4bCQpAgAs1fAQegFexy6hc+HvD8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vyaPp11deKtSbT9IjkaPDpukmcfwoo5YZx3Ar468eeMJfGGtzXA3JZoxW3ic5KJkn8zkk/Wuboooooooooooooooooor0P4MfFmX4WeMLbUprdr7TXUwX1orbTNCeoB/vDqDX0Xf+IE8Z6dLN8P9SXXoZwZTpJuBDd2q5+6yE4PpR8P9A1hLuC+1OwutNulmEZiv0KMgz+o96+kfF2syeMPDeh+HbKOHUdbkuUto+Rkuxwo3Hp9aw/iJ4D1z4deO9F8Nai8Ftq9zCZ9qvuUhVXnd0716ZofxIXw1af2VBJDLLHGS7o4zn0NYOt/GLTjpl3/aNsbu5jH7vKEqM98+1eZeCv2irbWNXvrFdXtrqwhVjJbADavbjNc5Lr+k+E/Ftnr13r0eieHtRkdcS/e9ztHY18//ALUXxh0jx1qKWGgSm5sYSUFwRjcoPUAjuec+1fP1FFFFFFFFFFFFFFFFFFFFSW1zLZzLNBI0Mq/ddDgj8a9a8GftS+OvCawwXF7F4hsYgFW11dPOUD2b72fxpPF/7TfinxIgFjHbeHG3bjJpe5H9sEkkfhXa+Bf2y9cmeGH4kS3njGKzgMWnX0rr9qsySN2HxlwQOjE9K6DxB8fvCWl6gb7wxr1/OJPma3v7Ndyk9RuHWr2iftWeBbexll8Y6Je+NpgMW+lxS/Y7XPrKy5Zh7V5vr37Tbwa7dTaH4V8LWNlKAyRWumFQgIB2ElgSV6E9yK8q8ZfEDWfHWpPeapc7mJGyKNQqRjsFA6Cucoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooor/9k=",
    "T2": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooopURpGCqpZjwABkmut034W6/f2KXstulhZsSqy3UgUk+y8t+OMVvf8KSli0uG6l16yM027ZBDFI5XHHzEgY/DNcZ4n8KXvhW6SK62SJIu6OaLJRvUcgHI9KyYIJLmZIoY2llc7VRBksfQCtW/wDB+taXEJLrTbiFf9pOR9R1H41jkYODwaKKKKKKKKKKKKKKKKKKKKKK6Twp4SbXC9xcF47KPqV6ufQV7f4Jt/DHh3w3qDR6fatqEuFhllTfLGO5DHoaoz+bcWvzZ2scgsalW/nQWkckSBLYZx/eOe9J+0PqPhrWPCHhltD0ybT7uSaRr8PJvXzAqhdnoCCT+NYHhfw1beGLWN4RnU9oLzkcqeuF9PrWzaajLaXb3DymRgdw3DPP41U8QeFdO8e21xdS26afqJ+5dwphCf8AbUdR715D4l8H6l4UvDBexqVxlZoW3xuPUGsWiiiiiiiiiiiiiiiiiiiuy8D+AJPEN3bS3zm005nw0p6kY7DvzgV6pFepYWsOl3VuBaWymOHYuNv49+e5qLT7GK71JLcyRwJIwG9+ig1PrEGn2F5c21nPNcGIEB26MR3+lVpbuSdIIwoJHUjr9K65PhzJqPg577W7WW0tINQtpEnkTGI8lZCAevBX8qybm1trbU7wWV2l3bpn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",
    "mask": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAAAAAAbPrZOAAACH0lEQVR42u3cW7KcMAxFUelc5j/jSPnIRy55VqosIqS9BtDtU8YPjMAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACc4Z0bJ7Mo+E1rnnlXD5sd7mW9YNhJywIfbaW/JWWM72HVNPRaMjl3DqwX/3rDFuk1eTUz8E/tyRw/hm9xp1/Sqs7buYfT5i9LKk7b7ZJ+IG+rwE/kbXRJa9Tf/FtDctXWsjZvx8BZ2lT1z5uzNx5p9u0cJtfcD7uZPp3oeE4PnB9mkVXHbuq/j84Fgb/M32npmbj9ejj/cHCuDU8eji9Qan3n4C5Ln7ws3TvTdf5hUOdDPJfF8Q2Xeue9H9JqdGD/vr3Mg63tEVi/np4jp6/DeVt7lQXNVdO1180UFdtptczrnqaaO+KWk5bMLKOmMOOjYXmcu+ftOvaDlR4dNx4ZS548/P2eP4YGzt9c8LGmMO1gqZa21flezZ+H+6IKgJpO1rbidW0r1l83ab1pWdoWOGYH9pq83UsPz7/Hwxie7npBj+x4byl5b4kxPCxwrpulc0Fg9/LE3Xr4FjnzfDP7VcT758zD32qJrbO0jw8czyXWto9PqOno9ek9HE/19NVrhlZ5PzcbwxE/FHrMn7SieBxf7ziIj2X3w7HoTGvht3hi2TFtTN9aRqy7W4qFn4hTWXrf9LW01pNWPHYGAgAAAAAAAAAAAAAAAAAAAAAA8P99BbaVW985YoJbAAAAAElFTkSuQmCC"
  },
  "3": {
    "sourceId": "UCSF-PDGM-0048 (Grade 4, Axial s92)",
    "T1": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooor2/wCDH7JHjL4w2kuoKq6HpCwGWO6u42Z5yVbYEjHOCQPmYqMNkbulfVPhL/glTo+v+E5rzU/G9/oOpJbtITJbJNCrAZGVG0kH/eBrJ1v/AIJdW/jL4Ly+LfhH4rvPFviS3ujbyeH7uGG3Ep8yNWjWaR41RkVmkJbIYYAwevuX7If/AAT3h/Zisofiz8STBrfjSzgjksfD8G17bSZZGClnk5E06hgAV+RG3lTIdjr9Vz/EjSr9dPtI/CMcnmyZcPDH5caDlR069O3rXnXxi0T4cXvinRYvFHws0LxfqF0xSAT2URNopbdk/Lyvr64r4L/aW/4J432jReKvG/w8aKbwrYH7RJp53ZiVj92LJLEDPQjj1xXyDonws8aeJftH9j+Edd1b7P8A677Bps0/l/72xTj8a5q4t5bWeSCeN4Zo2KPHIpVkYHBBB6EHtTKKKKKKKKKKKKKKKKKKK0PD3h7UvFmtWmkaPZTajqV2+yG2gXcznGT9AACSTwACTgCv0R+AX/BObQfCfim3j+Keq21xrjWJvrbRhhradGwEIb+I5D9cfSvs/V9b8JfDSzjsyII2jC+aygZKAen44o0X48+EL/wvqt0Llfs8VxBCiFOZEfAY9O1dV4b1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",
    "T1c": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooorv/AvwX1zxvC9yANPshGXWWZSWkODgKo9SByccHIzXsehfsc2OqaNJPeeIbjTLlYmfLxCRAQMjgYJz9a63Q/8AgnXd/Ff4MXHi74Wa/J4q8T2l+LS58MzRxW2FJGSJ5ZEUFR82DnIOBgjn1v4XfsBXn7L3gNPix8RLiwvfF1u0aWfhgRrcQWby/LueTJWSZQSQFBRSpIZzgrvXnj7TL/S7Owj8LwCZrgyNP5ceFix8sf3evvXFeObXwrNrdius+C9M166nJEayQKPIBbd2AyK+c/in+y9eWkGt+I/CyCXQ7MiSWEA4iDHgL1Ptz+deH2Hg/XtVMostF1C98r7/ANmtXk2/XaDisqSN4ZGjkVkdSVZWGCCOoIptFFFFFFFFFFFFFFFFFFWdM0y61m/hsrKB7q6mbakUYySf8AMknsBmvp74cfsu6fomsxx+MbyI6ibb7TDYHmOVTjaQe/frXut9qOieEoFgxGpQDeR1K49KXT/iTodzo97N5o8tJY41Xb95W4J/Cuv8G+Pdb8DWHl+ENSfT7WadL0pbnHmOoI5x1BBORWn8bv2hvEXxe0nw7pmqQwWmnwPL9pFtuVZrgAbWIJ7Lvxj+8a5LVSIrC2S1TeP4mHYVUurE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qGO1ggQxW9rGciNSSxyx5JJPX+VcnRRRRRRRRRRRRRRRRRW/p3xA8T6PpUOmWPiHU7PToZGmjtILuRIkdgAzBQcAnHJrW8AalJfeKITPdbbl+S0rY80gZAye/A+tfS978UjPeaPbraAeQ67gjZx78V7KmoNDJZsrGQgiVsdUUjjPp1rP+JPhXSdV0IX8jwtqKncgLAZwf8M10vw41nwb4d/ZT8SaLCIF8XXXiJ76xsXjKvNHtjVTvIwF2h+/XtXjieMb3xIqLdxyQTRsqyRYP7sr1x6/hW54o8bw+G9KCabDNJcQIXZ1jYA598VzviPxnYy/DmXVvFt2mm2YZWhsoJFea7fGQiLn8z0Hevj7XPF9/rU93mQx2kzkrb4BCLnIUHGeKw6KKKKKKKKKKKKKKKKKKKKAcHI4Nb2k+Otb0RkazvnjdG3K5AJB+pr0Hwv+1L4z8MjVyy6dq8mp2qWk0mowu7IituBTY64Oe5zU13+05q2o2qJeeGdAup0kVlZ459m3ByColySTjnI6Hg544zxZ8XfFXi3Vby7m1e7sLaeUypptjdTJaW4JyEijLnao7DJqo/xP8XyeQT4m1UPANsci3bq6jn+IHPf19PQVev8A42ePNTshaT+LNV+zAKPLiuGjBABHO3Gc559TgnJArjJJHmkaSR2d2OWZjkk+pNNoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooor//2Q==",
    "T2": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCADwAPABAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APyqoooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooorqfBvw21nxtepb2iRWquMrPev5UR/4EeK7BPgfBb3KWF/rCw6i8yxA2+2aIZOCcgjNT/Hv9nLVPgdrEFpcahZaslzGZon06dZwkYx/rCv3TyODXHfDzwxaa5rnl6hcS2ttFC80kkKBmGOgA9yQPxr6Z0Twt8Lrn4az6lqkbR+ILSQW0FqkIKyg872pfhj+zx4H+OF3rYvdVbwxDptk1ylyqIIy2flQs3GTnge1eA/Fn4Kah8NtRG25t9S06VysN1aSCQewfb91vavN2gkViCjZHtTCMHB4NFFFFFFFFFFFFFFFFFFFOiieeRY41LuxwFUZJNe36f8As2ar4f8ABuk+LPE0Ulnp+pqZLOHb+8cA8FlI+UGun8N+CPEPjW2j0uwtZorGM71ypEMY74PpXQ3HwB12Cwe6jvrOS4t8ulvBLmVsc4Arzy61q8t725j1FXeZw0c0Uw5YHG5WHvgV0GjaBpcXw48Qapptptvp762SRY1yIIQHJA9AW25rl2vN9ydwJQLWpoN7qN6p0C3ufs0OoyKZEZtqMVHG76ZNfSHwh1/4a/DBV0TxVax+Iru+uIxKjoJIImzgMvuM1R/bX8OeCvBvxludE0fwVo1lZ21rDKJYoNpmLoG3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",
    "mask": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAAAAAAbPrZOAAACKUlEQVR42u3cXVMCMQyF4XDw///jPeMForiACLZOmrzPneMM05Btm34sEQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQ3iF38xTh4Z+YnNQow+dY3STgy9y6W8C7qPXqt7DGI30dtV7N+4IB38l5mVF6sLe0mXW0KTy0+8vFH+l9vGPbqJTxflVXetBILR+wJmQ1c8C6lVXXHaUVodgi4nixUHLpDH80aOsxD+vv086ahUccT/G7R6V17Fda3n6chxScqy0eVC3gUwa3bbvXVBV+pKdkRtny6yfbqfIbAKo2aPnWxKTKlZb141TsKDct+ZktDpcZpT0l3mx7Wopn9vVceR62xvTlpaaly4NE166l9f2EpfziQZ/trLZ48DI1+ezJyKNaqmWmX1c9efCv/utCg5bdqQ8/+CJcehNvyhi+6g0AFTsQ192Fgv6Y7EPauspzKhJlriNnVGBaYoBys2nJxe94qHvh4eIBK1plePYlAKVPsNsuHmqvhz1r00elh2Qe6Zw7HjdebqidYbe7tmT6cKOA3a+0rH9BPBoNWpr5Bk/eDEtdAtZ1s0oXHhe7O9OSfMi2AT/ypHC1eficZfUpPBRdBq15XTl9aVl5lPY/XOJhtVQ+xenvaY27sLTGSx6j4013A0DXP0njBq/iuftdy9o/a6Fuh2nutYm3i9EtKi1P7NKHzCWgAwAAAAAAAAAAAAAAAAAAAAAAAAAAAADuewf4Z2m3zxy3QAAAAABJRU5ErkJggg=="
  }
};

  Object.defineProperty(exports, 'REAL_MRI_CASES', { enumerable: true, get: () => REAL_MRI_CASES });

  };
  __modules['./state.js'] = function (exports, __req, module) {
const { APP_META, INITIAL_USERS, INITIAL_SESSIONS, INITIAL_MODEL_VERSIONS, INITIAL_CASES, INITIAL_AUDIT_LOG, PIPELINE_STEPS } = __req('./data.js');

function nowTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Password verification in memory only (tidak menyimpan password atau token di local storage)
const DEMO_CREDENTIALS = {
  'radiologist@hospital.org': 'DgrMri#2026',
  'admin@hospital.org': 'AdminMri#2026',
  'auditor@hospital.org': 'AuditMri#2026',
  'inactive.doc@hospital.org': 'DgrMri#2026',
};

const listeners = new Set();
let processingTimer = null;
let inactivityTimer = null;
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

const state = {
  currentRoute: 'login', // login | dashboard | new-analysis | mri-review | processing | results | case-history | case-detail | model-info | settings
  selectedCaseCode: 'DGR-2026-0142',
  selectedCaseRevision: 1,
  caseDetailTab: 'OverviewTab',
  settingsTab: 'MyProfileTab',
  historyFilters: {
    search: '',
    analysisStatus: 'All',
    reviewStatus: 'All',
    modelVersion: 'All',
    dateFrom: '',
    dateTo: '',
    sortBy: 'uploadDateDesc',
    page: 1,
    pageSize: 6,
  },
  currentUser: null,
  failedLoginAttempts: 0,
  loginLockedUntil: 0,
  lastUpdated: nowTimestamp(),
  users: clone(INITIAL_USERS),
  sessions: clone(INITIAL_SESSIONS),
  modelVersions: clone(INITIAL_MODEL_VERSIONS),
  cases: clone(INITIAL_CASES),
  auditLog: clone(INITIAL_AUDIT_LOG),
  retentionPolicy: {
    activeRetentionDays: 3650,
    archiveAfterDays: 365,
    storageUsedGB: 142.8,
    storageQuotaGB: 500,
    deletionRequests: [
      {
        id: 'del-1',
        caseCode: 'DGR-2026-0102',
        requestedBy: 'admin@hospital.org',
        reason: 'Retensi uji coba non-klinis selesai',
        status: 'Pending Approval',
        requestedAt: '2026-12-05 11:00',
      },
    ],
  },
  draftAnalysis: null,
  toasts: [],
};

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  state.lastUpdated = nowTimestamp();
  listeners.forEach((fn) => fn(state));
}

function addToast(message) {
  const id = Date.now() + Math.random();
  state.toasts.push({ id, message });
  notify();
  setTimeout(() => {
    state.toasts = state.toasts.filter((t) => t.id !== id);
    notify();
  }, 4000);
}

function recordAuditEvent({ category, caseCode = '-', action }) {
  const userEmail = state.currentUser ? state.currentUser.email : 'anonymous';
  const role = state.currentUser ? state.currentUser.role : 'Unauthenticated';
  state.auditLog.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: nowTimestamp(),
    user: userEmail,
    role,
    category,
    caseCode,
    action,
  });
}

function resetInactivityTimer() {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  if (!state.currentUser) return;
  inactivityTimer = setTimeout(() => {
    logout('Session timeout dan logout otomatis setelah periode tidak aktif.');
  }, SESSION_TIMEOUT_MS);
}

function navigate(route, params = {}) {
  if (!state.currentUser && route !== 'login') {
    state.currentRoute = 'login';
    notify();
    return;
  }
  if (params.caseCode) {
    state.selectedCaseCode = params.caseCode;
  }
  if (params.revision) {
    state.selectedCaseRevision = params.revision;
  }
  if (params.caseDetailTab) {
    state.caseDetailTab = params.caseDetailTab;
  }
  if (params.settingsTab) {
    state.settingsTab = params.settingsTab;
  }
  if (params.historyFilters) {
    state.historyFilters = { ...state.historyFilters, ...params.historyFilters, page: 1 };
  }
  state.currentRoute = route;
  resetInactivityTimer();
  window.scrollTo({ top: 0, behavior: 'auto' });
  notify();
}

function authenticate(email, password) {
  const now = Date.now();
  if (state.loginLockedUntil > now) {
    return {
      ok: false,
      type: 'locked',
      message: 'Percobaan login dibatasi sementara karena terlalu banyak kegagalan autentikasi.',
    };
  }

  const normalized = (email || '').trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === normalized);
  const expectedPassword = DEMO_CREDENTIALS[normalized];

  if (!user || !expectedPassword || password !== expectedPassword) {
    state.failedLoginAttempts += 1;
    if (state.failedLoginAttempts >= 5) {
      state.loginLockedUntil = Date.now() + 60 * 1000;
    }
    recordAuditEvent({
      category: 'AuthEvent',
      action: `Kegagalan autentikasi untuk input email (${normalized || 'kosong'})`,
    });
    return {
      ok: false,
      type: 'invalid',
      message: 'Email atau password tidak valid.',
    };
  }

  if (!user.active) {
    recordAuditEvent({
      category: 'AuthEvent',
      action: `Percobaan masuk akun dinonaktifkan (${user.email})`,
    });
    return {
      ok: false,
      type: 'disabled',
      message: 'Akun Anda dinonaktifkan. Silakan hubungi administrator.',
    };
  }

  state.failedLoginAttempts = 0;
  state.loginLockedUntil = 0;
  user.lastLogin = nowTimestamp();
  state.currentUser = user;
  state.currentRoute = 'dashboard';
  state.settingsTab = 'MyProfileTab';
  recordAuditEvent({
    category: 'AuthEvent',
    action: 'Login berhasil',
  });
  resetInactivityTimer();
  notify();
  return { ok: true };
}

function logout(reasonMessage = '') {
  if (state.currentUser) {
    recordAuditEvent({
      category: 'AuthEvent',
      action: reasonMessage ? `Logout otomatis: ${reasonMessage}` : 'Logout',
    });
  }
  if (inactivityTimer) clearTimeout(inactivityTimer);
  if (processingTimer) clearInterval(processingTimer);
  state.currentUser = null;
  state.currentRoute = 'login';
  notify();
  if (reasonMessage) addToast(reasonMessage);
}

function getActiveModel() {
  return state.modelVersions.find((m) => m.status === 'Active') || state.modelVersions[0];
}

function getSelectedCase() {
  return (
    state.cases.find(
      (c) => c.caseCode === state.selectedCaseCode && c.revision === state.selectedCaseRevision
    ) ||
    state.cases.find((c) => c.caseCode === state.selectedCaseCode) ||
    state.cases[0]
  );
}

function getNotifications() {
  const items = [];
  state.cases.forEach((c) => {
    if (c.analysisStatus === 'Completed' && c.reviewStatus === 'Awaiting Review') {
      items.push({
        caseCode: c.caseCode,
        revision: c.revision,
        text: `${c.caseCode}: Hasil selesai — Awaiting Review`,
        route: 'results',
      });
    } else if (c.analysisStatus === 'QC Failed' || c.analysisStatus === 'Failed') {
      items.push({
        caseCode: c.caseCode,
        revision: c.revision,
        text: `${c.caseCode}: ${c.analysisStatus}`,
        route: c.analysisStatus === 'QC Failed' ? 'mri-review' : 'processing',
      });
    } else if (c.analysisStatus === 'QC Required') {
      items.push({
        caseCode: c.caseCode,
        revision: c.revision,
        text: `${c.caseCode}: QC Required`,
        route: 'mri-review',
      });
    }
  });
  return items;
}

function getPermittedCases() {
  if (!state.currentUser) return [];
  // Administrator & Auditor can view unit cases; Radiologist views unit cases
  return state.cases;
}

function canAccessRoute(route) {
  if (!state.currentUser) return route === 'login';
  return true;
}

function hasRole(...roles) {
  return state.currentUser && roles.includes(state.currentUser.role);
}

function saveOrSubmitCase({ form, files, mode, existingCaseCode = null, existingRevision = null }) {
  const activeModel = getActiveModel();
  const isRevision = Boolean(existingCaseCode);
  let targetCase = null;

  if (isRevision) {
    targetCase = state.cases.find(
      (c) => c.caseCode === existingCaseCode && c.revision === existingRevision
    );
  }

  const status = mode === 'draft' ? 'Draft' : 'QC Required';

  if (targetCase && (targetCase.analysisStatus === 'Draft' || targetCase.analysisStatus === 'QC Required' || targetCase.analysisStatus === 'QC Failed')) {
    targetCase.studyDate = form.studyDate;
    targetCase.age = form.age;
    targetCase.sex = form.sex;
    targetCase.clinicalNotes = form.clinicalNotes;
    targetCase.dataUseConfirmed = form.dataUseConfirmed;
    targetCase.files = clone(files);
    targetCase.analysisStatus = status;
    targetCase.uploadDate = nowTimestamp();
    if (files.mask?.isBinaryWarning) {
      targetCase.maskStats = {
        uniqueLabels: [1],
        counts: { 1: 31200, 2: 0, 4: 0 },
        totalVoxels: 31200,
        coveragePct: '0.35%',
        isBinaryWarning: true,
        unknownLabels: [],
      };
      targetCase.qc.checklist.ExpectedMaskLabelsPresent = false;
      targetCase.qc.checklist.NoCriticalQCError = false;
    } else {
      targetCase.maskStats = {
        uniqueLabels: [1, 2, 4],
        counts: { 1: 12140, 2: 23800, 4: 14920 },
        totalVoxels: 50860,
        coveragePct: '0.57%',
        isBinaryWarning: false,
        unknownLabels: [],
      };
      targetCase.qc.checklist.ExpectedMaskLabelsPresent = true;
      targetCase.qc.checklist.NoCriticalQCError = true;
    }
    recordAuditEvent({
      category: 'UploadEvent',
      caseCode: targetCase.caseCode,
      action: mode === 'draft' ? 'Menyimpan pembaruan draft kasus' : 'Mengunggah/memperbarui file dan mengirim ke QC',
    });
    state.selectedCaseCode = targetCase.caseCode;
    state.selectedCaseRevision = targetCase.revision;
    return targetCase;
  }

  const maxRev = state.cases
    .filter((c) => c.caseCode === form.caseCode)
    .reduce((max, c) => Math.max(max, c.revision), 0);

  const maskIsBinary = Boolean(files.mask?.isBinaryWarning);

  const newCase = {
    caseCode: form.caseCode,
    revision: maxRev + 1,
    studyDate: form.studyDate || nowTimestamp().slice(0, 10),
    uploadDate: nowTimestamp(),
    ownerId: state.currentUser.id,
    department: state.currentUser.department,
    age: form.age || '',
    sex: form.sex || '',
    clinicalNotes: form.clinicalNotes || '',
    dataUseConfirmed: form.dataUseConfirmed,
    analysisStatus: status,
    reviewStatus: 'Awaiting Review',
    modelVersion: activeModel.id,
    preprocessingVersion: activeModel.preprocessingVersion,
    featurePipelineVersion: activeModel.featureSchemaVersion,
    thresholdVersion: activeModel.thresholdVersion,
    files: clone(files),
    geometry: {
      dimensions: files.T1?.dimensions || '240 × 240 × 155',
      voxelSpacing: files.T1?.voxelSpacing || '1.0 × 1.0 × 1.0 mm',
      orientation: 'RAS (LPI-aligned)',
      affineSummary: 'diag(-1.0, -1.0, 1.0, 1.0)',
      origin: '(0.0, 0.0, 0.0)',
      fileIntegrity: maskIsBinary ? 'Verified (Binary mask warning)' : 'Verified (3D volume + labelmap)',
      seedVariant: (state.cases.length % 3) + 1,
    },
    maskStats: maskIsBinary
      ? {
          uniqueLabels: [1],
          counts: { 1: 31200, 2: 0, 4: 0 },
          totalVoxels: 31200,
          coveragePct: '0.35%',
          isBinaryWarning: true,
          unknownLabels: [],
        }
      : {
          uniqueLabels: [1, 2, 4],
          counts: { 1: 12140, 2: 23800, 4: 14920 },
          totalVoxels: 50860,
          coveragePct: '0.57%',
          isBinaryWarning: false,
          unknownLabels: [],
        },
    qc: {
      checklist: {
        AllSequencesReadable: Boolean(files.T1 && files.T1c && files.T2),
        SequenceIdentityConfirmed: Boolean(files.T1?.confirmedSequence && files.T1c?.confirmedSequence && files.T2?.confirmedSequence),
        SameVolumeGeometry: true,
        MaskAlignedWithMRI: true,
        ExpectedMaskLabelsPresent: !maskIsBinary,
        NoCriticalQCError: !maskIsBinary,
      },
      reviewer: '',
      timestamp: '',
      ruleVersion: APP_META.qcRuleVersion,
      rejectionReason: '',
    },
    pipeline: null,
    result: null,
    notes: [],
  };

  state.cases.unshift(newCase);
  state.selectedCaseCode = newCase.caseCode;
  state.selectedCaseRevision = newCase.revision;
  recordAuditEvent({
    category: 'UploadEvent',
    caseCode: newCase.caseCode,
    action: `${mode === 'draft' ? 'Draft dibuat' : 'Kasus dibuat & diunggah'} (rev ${newCase.revision})`,
  });
  notify();
  return newCase;
}

function confirmCaseQC(caseObj) {
  caseObj.qc.reviewer = state.currentUser.displayName;
  caseObj.qc.timestamp = nowTimestamp();
  caseObj.qc.rejectionReason = '';
  caseObj.analysisStatus = 'Processing';
  caseObj.pipeline = {
    submittedAt: nowTimestamp(),
    startedAt: nowTimestamp(),
    steps: PIPELINE_STEPS.map((s, idx) => ({
      ...s,
      status: idx === 0 ? 'Running' : 'Waiting',
      startedAt: idx === 0 ? nowTimestamp() : '',
      message: idx === 0 ? 'Memverifikasi integritas file T1, T1c, T2, dan mask.' : '',
    })),
    logs: [
      `[${nowTimestamp()}] Pipeline started with locked model ${caseObj.modelVersion}.`,
    ],
  };

  recordAuditEvent({
    category: 'QCEvent',
    caseCode: caseObj.caseCode,
    action: `Confirm QC (${caseObj.qc.ruleVersion}) — lanjut ke Processing`,
  });
  recordAuditEvent({
    category: 'ProcessingEvent',
    caseCode: caseObj.caseCode,
    action: `Pipeline dimulai (${caseObj.modelVersion})`,
  });
  startPipelineSimulation(caseObj);
  notify();
}

function rejectCaseQC(caseObj, reason) {
  caseObj.analysisStatus = 'QC Failed';
  caseObj.reviewStatus = 'Requires Follow-up';
  caseObj.qc.reviewer = state.currentUser.displayName;
  caseObj.qc.timestamp = nowTimestamp();
  caseObj.qc.rejectionReason = reason;
  recordAuditEvent({
    category: 'QCEvent',
    caseCode: caseObj.caseCode,
    action: `QC Failed / Returned for correction: ${reason}`,
  });
  notify();
}

function startPipelineSimulation(caseObj) {
  if (processingTimer) clearInterval(processingTimer);
  processingTimer = setInterval(() => {
    if (!caseObj.pipeline || caseObj.analysisStatus !== 'Processing') {
      clearInterval(processingTimer);
      return;
    }
    const steps = caseObj.pipeline.steps;
    const runningIdx = steps.findIndex((s) => s.status === 'Running');
    if (runningIdx === -1) {
      const waitingIdx = steps.findIndex((s) => s.status === 'Waiting');
      if (waitingIdx === -1) {
        finishPipeline(caseObj);
        clearInterval(processingTimer);
        return;
      }
      steps[waitingIdx].status = 'Running';
      steps[waitingIdx].startedAt = nowTimestamp();
      caseObj.pipeline.logs.push(`[${nowTimestamp()}] ${steps[waitingIdx].id}: Running`);
    } else {
      steps[runningIdx].status = 'Completed';
      steps[runningIdx].message = 'Completed';
      caseObj.pipeline.logs.push(`[${nowTimestamp()}] ${steps[runningIdx].id}: Completed`);
      if (runningIdx + 1 < steps.length) {
        steps[runningIdx + 1].status = 'Running';
        steps[runningIdx + 1].startedAt = nowTimestamp();
        caseObj.pipeline.logs.push(`[${nowTimestamp()}] ${steps[runningIdx + 1].id}: Running`);
      } else {
        finishPipeline(caseObj);
        clearInterval(processingTimer);
      }
    }
    notify();
  }, 1100);
}

async function finishPipeline(caseObj) {
  let apiResult = null;
  if (typeof window !== 'undefined' && window.location && window.location.protocol.startsWith('http')) {
    try {
      const filenames = Object.values(caseObj.files || {})
        .map((f) => f?.name)
        .filter(Boolean);
      const resp = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseCode: caseObj.caseCode,
          maskCounts: caseObj.maskStats?.counts || {},
          totalVoxels: caseObj.maskStats?.totalVoxels || 0,
          filenames,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) {
          apiResult = data;
        }
      }
    } catch {
      // Safe fallback to local calibrated simulation when offline or standalone
    }
  }

  caseObj.analysisStatus = 'Completed';
  caseObj.reviewStatus = 'Awaiting Review';

  if (apiResult) {
    caseObj.result = {
      predictedClass: apiResult.predictedClass,
      predictedClassDetail: apiResult.predictedClassDetail,
      modelScore: apiResult.modelScore,
      scoreValidatedForDisplay: true,
      appliedThreshold: apiResult.appliedThreshold,
      inferenceTimestamp: apiResult.inferenceTimestamp || nowTimestamp(),
      inferenceSource: `models/dgr_mri.joblib (${apiResult.featureSource})`,
    };
    caseObj.pipeline.logs.push(
      `[${nowTimestamp()}] Step7_ModelInference: Real Extra Trees inference via models/dgr_mri.joblib (${apiResult.featureSource}).`,
      `[${nowTimestamp()}] Step8_ThresholdAndCalibration: Calibrated score=${apiResult.modelScore.toFixed(4)} | ${apiResult.appliedThreshold}.`,
      `[${nowTimestamp()}] Inference finished: ${caseObj.result.predictedClass} (${caseObj.result.predictedClassDetail}).`
    );
  } else {
    const label4Ratio = caseObj.maskStats.counts[4] / Math.max(1, caseObj.maskStats.totalVoxels);
    const isGrade4 = label4Ratio > 0.15;
    caseObj.result = {
      predictedClass: isGrade4 ? 'Grade 4' : 'Lower grade',
      predictedClassDetail: isGrade4 ? 'WHO CNS Grade 4' : 'WHO CNS Grade 2–3',
      modelScore: isGrade4 ? 0.92 : 0.19,
      scoreValidatedForDisplay: true,
      appliedThreshold: `0.74 (${caseObj.thresholdVersion})`,
      inferenceTimestamp: nowTimestamp(),
      inferenceSource: 'Local standalone fallback',
    };
    caseObj.pipeline.logs.push(
      `[${nowTimestamp()}] Inference finished (standalone fallback): ${caseObj.result.predictedClass} (${caseObj.result.predictedClassDetail}).`
    );
  }

  recordAuditEvent({
    category: 'ResultEvent',
    caseCode: caseObj.caseCode,
    action: `Inference completed (${caseObj.modelVersion}${apiResult ? ' · dgr_mri.joblib' : ' · standalone'})`,
  });
  notify();
}

function advanceProcessingNow(caseObj) {
  if (!caseObj.pipeline || caseObj.analysisStatus !== 'Processing') return;
  const steps = caseObj.pipeline.steps;
  const runningIdx = steps.findIndex((s) => s.status === 'Running');
  if (runningIdx !== -1) {
    steps[runningIdx].status = 'Completed';
    caseObj.pipeline.logs.push(`[${nowTimestamp()}] ${steps[runningIdx].id}: Completed`);
    if (runningIdx + 1 < steps.length) {
      steps[runningIdx + 1].status = 'Running';
      steps[runningIdx + 1].startedAt = nowTimestamp();
    } else {
      finishPipeline(caseObj);
    }
  }
  notify();
}

  Object.defineProperty(exports, 'subscribe', { enumerable: true, get: () => subscribe });
  Object.defineProperty(exports, 'notify', { enumerable: true, get: () => notify });
  Object.defineProperty(exports, 'addToast', { enumerable: true, get: () => addToast });
  Object.defineProperty(exports, 'recordAuditEvent', { enumerable: true, get: () => recordAuditEvent });
  Object.defineProperty(exports, 'resetInactivityTimer', { enumerable: true, get: () => resetInactivityTimer });
  Object.defineProperty(exports, 'navigate', { enumerable: true, get: () => navigate });
  Object.defineProperty(exports, 'authenticate', { enumerable: true, get: () => authenticate });
  Object.defineProperty(exports, 'logout', { enumerable: true, get: () => logout });
  Object.defineProperty(exports, 'getActiveModel', { enumerable: true, get: () => getActiveModel });
  Object.defineProperty(exports, 'getSelectedCase', { enumerable: true, get: () => getSelectedCase });
  Object.defineProperty(exports, 'getNotifications', { enumerable: true, get: () => getNotifications });
  Object.defineProperty(exports, 'getPermittedCases', { enumerable: true, get: () => getPermittedCases });
  Object.defineProperty(exports, 'canAccessRoute', { enumerable: true, get: () => canAccessRoute });
  Object.defineProperty(exports, 'hasRole', { enumerable: true, get: () => hasRole });
  Object.defineProperty(exports, 'saveOrSubmitCase', { enumerable: true, get: () => saveOrSubmitCase });
  Object.defineProperty(exports, 'confirmCaseQC', { enumerable: true, get: () => confirmCaseQC });
  Object.defineProperty(exports, 'rejectCaseQC', { enumerable: true, get: () => rejectCaseQC });
  Object.defineProperty(exports, 'startPipelineSimulation', { enumerable: true, get: () => startPipelineSimulation });
  Object.defineProperty(exports, 'advanceProcessingNow', { enumerable: true, get: () => advanceProcessingNow });
  Object.defineProperty(exports, 'state', { enumerable: true, get: () => state });

  };
  __modules['./pages/caseDetail.js'] = function (exports, __req, module) {
const { state, navigate, getSelectedCase, recordAuditEvent, addToast, notify, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderCaseHeader, renderStatusBadge, showConfirmationDialog, escapeHtml } = __req('./components.js');
const { createMRIViewerComponent } = __req('./mriViewer.js');
const { initNewAnalysisForRevision } = __req('./pages/newAnalysis.js');
const { downloadCaseReport } = __req('./pages/results.js');

function renderCaseDetailPage(root) {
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

  Object.defineProperty(exports, 'renderCaseDetailPage', { enumerable: true, get: () => renderCaseDetailPage });

  };
  __modules['./pages/caseHistory.js'] = function (exports, __req, module) {
const { ANALYSIS_STATUSES, REVIEW_STATUSES } = __req('./data.js');
const { state, navigate, getPermittedCases, recordAuditEvent, addToast, notify, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, showConfirmationDialog, escapeHtml } = __req('./components.js');

function renderCaseHistoryPage(root) {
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

  const canCreate = hasRole('Radiologist/Doctor');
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
          <input id="hist-search" type="text" class="form-input" value="${escapeHtml(f.search)}" placeholder="Enter case code..." />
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
          <label class="form-label" for="hist-date-from">Study Date From</label>
          <input id="hist-date-from" type="date" class="form-input" value="${escapeHtml(f.dateFrom)}" />
        </div>
        <div>
          <label class="form-label" for="hist-date-to">Study Date To</label>
          <input id="hist-date-to" type="date" class="form-input" value="${escapeHtml(f.dateTo)}" />
        </div>
        <div>
          <label class="form-label" for="hist-sort">Sorting</label>
          <select id="hist-sort" class="form-select">
            <option value="uploadDateDesc" ${f.sortBy === 'uploadDateDesc' ? 'selected' : ''}>Upload Date (Newest)</option>
            <option value="studyDateDesc" ${f.sortBy === 'studyDateDesc' ? 'selected' : ''}>Study Date (Newest)</option>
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
          No cases match the current search and filter criteria.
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

  Object.defineProperty(exports, 'renderCaseHistoryPage', { enumerable: true, get: () => renderCaseHistoryPage });

  };
  __modules['./pages/dashboard.js'] = function (exports, __req, module) {
const { ANALYSIS_STATUSES } = __req('./data.js');
const { state, navigate, getPermittedCases, getActiveModel, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } = __req('./components.js');

let dashSearch = '';
let dashStatus = 'All';
let dashDateFrom = '';
let dashDateTo = '';

function renderDashboardPage(root) {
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

  const canCreate = hasRole('Radiologist/Doctor');

  const html = `
    <section class="card" aria-label="WelcomeSection">
      <div class="page-header" style="margin-bottom:0;">
        <div>
          <h1 class="page-title" style="margin-bottom:6px;">Welcome, ${escapeHtml(user.displayName)}</h1>
          <div class="btn-row">
            <span class="badge badge-info">${escapeHtml(user.role)}</span>
            <span style="font-size:0.9rem; color:var(--text-muted);">Last updated: ${escapeHtml(state.lastUpdated)}</span>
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

        <div class="dashboard-filter-grid">
          <div>
            <label class="form-label" for="dash-search">Search by Case Code</label>
            <input id="dash-search" type="text" class="form-input" value="${escapeHtml(dashSearch)}" placeholder="Enter case code..." />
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
          <div>
            <label class="form-label" for="dash-date-from">Study Date From</label>
            <input id="dash-date-from" type="date" class="form-input" value="${escapeHtml(dashDateFrom)}" />
          </div>
          <div>
            <label class="form-label" for="dash-date-to">Study Date To</label>
            <input id="dash-date-to" type="date" class="form-input" value="${escapeHtml(dashDateTo)}" />
          </div>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="alert" style="margin-bottom:0;">
            No cases match the current filters.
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
            <div style="font-weight:600; margin-bottom:6px;">Clinical Notice</div>
            <div style="font-size:0.93rem; color:var(--text-muted);">
              DGR-MRI outputs are decision-support predictions only, not a definitive diagnosis, and incomplete runs must not be interpreted as clinical results.
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:0;">
            <div style="font-weight:600; margin-bottom:6px;">Data Quality Notice</div>
            <div style="font-size:0.93rem; color:var(--text-muted);">
              Pipeline requires T1, T1c, and T2 sequences (FLAIR excluded) and tumor segmentation mask labels 1, 2, and 4.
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

  Object.defineProperty(exports, 'renderDashboardPage', { enumerable: true, get: () => renderDashboardPage });

  };
  __modules['./pages/login.js'] = function (exports, __req, module) {
const { APP_META } = __req('./data.js');
const { authenticate, recordAuditEvent } = __req('./state.js');
const { escapeHtml } = __req('./components.js');

let showPassword = false;
let feedbackState = null; // { type: 'invalid'|'disabled'|'server'|'locked', message: string }
let forgotMode = false;
let forgotSentMessage = '';
let bgFxFrame = null;

function renderLoginPage(root) {
  if (bgFxFrame) {
    cancelAnimationFrame(bgFxFrame);
    bgFxFrame = null;
  }

  root.innerHTML = `
    <div class="auth-layout">
      <section class="auth-visual-panel" id="auth-visual-panel" aria-label="BrandPanel">
        <div class="auth-visual-bg-layer" id="auth-visual-bg-layer" aria-hidden="true"></div>
        <canvas class="auth-visual-fx-canvas" id="auth-visual-fx-canvas" aria-hidden="true"></canvas>
        <div class="auth-visual-scrim" aria-hidden="true"></div>

        <div class="auth-visual-content">
          <div class="auth-visual-badge">
            <span class="auth-visual-badge-dot"></span>
            <span>Neuro-Oncology 3D Radiomics</span>
          </div>
          <h1 class="auth-visual-title">${escapeHtml(APP_META.appName)}</h1>
          <p class="auth-visual-subtitle">
            Non-invasive diffuse glioma grading (Lower Grade vs. Grade 4) powered by multi-sequence MRI radiomics.
          </p>
          <div class="auth-seq-pills" aria-label="Supported MRI sequences">
            <span class="auth-seq-pill">T1</span>
            <span class="auth-seq-pill">T1c</span>
            <span class="auth-seq-pill">T2</span>
          </div>
        </div>
      </section>

      <main class="auth-form-panel">
        <div class="auth-form-inner">
          <div style="margin-bottom:24px;">
            <h2 class="page-title" style="font-size:2.15rem; margin-bottom:0;">${forgotMode ? 'Reset Password' : 'Sign in'}</h2>
            ${
              forgotMode
                ? `<p class="supporting-text" style="margin-top:6px;">Reset your password via your registered institutional email.</p>`
                : ''
            }
          </div>

          ${
            forgotMode
              ? renderForgotPasswordForm()
              : renderLoginForm()
          }

          <div class="security-footer" style="border-top:none; margin-top:26px;">
            <a href="#" id="privacy-notice-link">Privacy Notice</a>
            <span>${escapeHtml(APP_META.versionLabel)}</span>
          </div>
        </div>
      </main>
    </div>
  `;

  const panel = root.querySelector('#auth-visual-panel');
  const bgLayer = root.querySelector('#auth-visual-bg-layer');
  const fxCanvas = root.querySelector('#auth-visual-fx-canvas');

  if (panel && bgLayer) {
    panel.addEventListener('mousemove', (e) => {
      const rect = panel.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      bgLayer.style.animation = 'none';
      bgLayer.style.transform = `translate3d(${-nx * 18}px, ${-ny * 14}px, 24px) scale(1.09) rotateY(${nx * 6}deg) rotateX(${-ny * 5}deg)`;
    });
    panel.addEventListener('mouseleave', () => {
      bgLayer.style.transform = '';
      bgLayer.style.animation = '';
    });
  }

  if (fxCanvas) startNeuralDepthParticles(fxCanvas);
  bindLoginEvents(root);
}

function startNeuralDepthParticles(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const particles = Array.from({ length: 38 }, (_, i) => ({
    x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
    y: (Math.sin(i * 78.233) * 43758.5453) % 1,
    z: 0.2 + (i % 8) * 0.11,
    vx: ((i % 2 === 0 ? 1 : -1) * (0.00025 + (i % 5) * 0.00008)),
    vy: -0.00025 - (i % 4) * 0.00008,
    color: i % 3 === 0 ? '94, 234, 212' : i % 3 === 1 ? '139, 92, 246' : '1, 146, 198',
    phase: i * 0.6,
  })).map((p) => ({ ...p, x: Math.abs(p.x), y: Math.abs(p.y) }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 700;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  let t = 0;
  function frame() {
    if (!document.body.contains(canvas)) return;
    t += 0.018;
    const { w, h } = resize();
    ctx.clearRect(0, 0, w, h);

    particles.forEach((p) => {
      p.x = (p.x + p.vx + 1) % 1;
      p.y = (p.y + p.vy + 1) % 1;
      const sx = p.x * w;
      const sy = p.y * h;
      const pulse = 0.75 + Math.sin(t * 2 + p.phase) * 0.25;
      const r = (3.5 + p.z * 7.5) * pulse;

      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.4);
      grad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * p.z})`);
      grad.addColorStop(0.4, `rgba(${p.color}, ${0.48 * p.z})`);
      grad.addColorStop(1, `rgba(${p.color}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    bgFxFrame = requestAnimationFrame(frame);
  }

  bgFxFrame = requestAnimationFrame(frame);
}

function renderLoginForm() {
  return `
    <form id="login-form" novalidate>
      <div class="form-group">
        <label class="form-label" for="login-email">Email</label>
        <input id="login-email" type="email" class="form-input" autocomplete="username" required placeholder="name@hospital.org" />
      </div>

      <div class="form-group">
        <label class="form-label" for="login-password">Password</label>
        <div class="password-inline-wrap">
          <input id="login-password" type="${showPassword ? 'text' : 'password'}" class="form-input" autocomplete="current-password" required placeholder="Enter password" />
          <button type="button" class="password-eye-btn" id="toggle-password-btn" aria-label="${showPassword ? 'Hide password' : 'Show password'}">
            ${
              showPassword
                ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
                : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
            }
          </button>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; font-size:0.88rem;">
        <a href="#" id="forgot-password-link">Forgot password?</a>
        <span style="color:var(--dynamic-blue); font-weight:500;">Role-based access</span>
      </div>

      ${
        feedbackState
          ? `
        <div class="alert ${feedbackState.type === 'disabled' || feedbackState.type === 'locked' ? 'alert-warning' : 'alert-danger'}" role="alert" aria-label="AuthenticationFeedback">
          ${escapeHtml(feedbackState.message)}
        </div>
      `
          : ''
      }

      <button type="submit" class="btn btn-primary" style="width:100%; padding:13px; border-radius:10px; font-weight:700; letter-spacing:0.04em; background:linear-gradient(90deg, #0192C6 0%, #004499 100%);">SIGN IN</button>
    </form>

    <div class="auth-divider"><span>or continue with role-based access</span></div>

    <div class="role-grid-2x2">
      <button type="button" class="role-pill-btn" data-fill-email="radiologist@hospital.org" data-fill-pass="DgrMri#2026">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span>Radiologist / Doctor</span>
      </button>
      <button type="button" class="role-pill-btn" data-fill-email="admin@hospital.org" data-fill-pass="AdminMri#2026">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Administrator</span>
      </button>
      <button type="button" class="role-pill-btn" data-fill-email="auditor@hospital.org" data-fill-pass="AuditMri#2026">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        <span>Auditor</span>
      </button>
      <button type="button" class="role-pill-btn" data-fill-email="inactive.doc@hospital.org" data-fill-pass="DgrMri#2026">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
        <span>Disabled Account</span>
      </button>
    </div>
  `;
}

function renderForgotPasswordForm() {
  return `
    <form id="forgot-form" novalidate>
      <div class="form-group">
        <label class="form-label" for="forgot-email">Registered Email</label>
        <input id="forgot-email" type="email" class="form-input" required placeholder="name@hospital.org" />
      </div>
      ${
        forgotSentMessage
          ? `<div class="alert alert-success" role="status">${escapeHtml(forgotSentMessage)}</div>`
          : ''
      }
      <div class="btn-row" style="justify-content:space-between;">
        <button type="button" class="btn btn-outline" id="back-to-login-btn">Back to Sign in</button>
        <button type="submit" class="btn btn-primary">Send Reset Link</button>
      </div>
    </form>
  `;
}

function bindLoginEvents(root) {
  root.querySelector('#toggle-password-btn')?.addEventListener('click', () => {
    const emailVal = root.querySelector('#login-email')?.value || '';
    const passVal = root.querySelector('#login-password')?.value || '';
    showPassword = !showPassword;
    renderLoginPage(root);
    const eEl = root.querySelector('#login-email');
    const pEl = root.querySelector('#login-password');
    if (eEl) eEl.value = emailVal;
    if (pEl) pEl.value = passVal;
  });

  root.querySelectorAll('[data-fill-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eEl = root.querySelector('#login-email');
      const pEl = root.querySelector('#login-password');
      if (eEl) eEl.value = btn.dataset.fillEmail;
      if (pEl) pEl.value = btn.dataset.fillPass;
    });
  });

  root.querySelector('#login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = root.querySelector('#login-email')?.value.trim() || '';
    const password = root.querySelector('#login-password')?.value || '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      feedbackState = { type: 'invalid', message: 'Please enter a valid email address.' };
      renderLoginPage(root);
      return;
    }
    if (!password) {
      feedbackState = { type: 'invalid', message: 'Password is required.' };
      renderLoginPage(root);
      return;
    }

    const res = authenticate(email, password);
    if (!res.ok) {
      feedbackState = { type: res.type, message: res.message };
      renderLoginPage(root);
    } else {
      feedbackState = null;
    }
  });

  root.querySelector('#forgot-password-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    forgotMode = true;
    forgotSentMessage = '';
    feedbackState = null;
    renderLoginPage(root);
  });

  root.querySelector('#back-to-login-btn')?.addEventListener('click', () => {
    forgotMode = false;
    forgotSentMessage = '';
    renderLoginPage(root);
  });

  root.querySelector('#forgot-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = root.querySelector('#forgot-email')?.value.trim() || '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      forgotSentMessage = 'Please enter a valid email address.';
      renderLoginPage(root);
      return;
    }
    recordAuditEvent({
      category: 'AuthEvent',
      action: 'Password reset requested (email registration status not disclosed)',
    });
    forgotSentMessage = 'If this email is registered in the system, password reset instructions will be sent.';
    renderLoginPage(root);
  });

  root.querySelector('#privacy-notice-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-dialog">
          <h3>Privacy &amp; Security Notice</h3>
          <ul style="padding-left:20px; margin-bottom:18px;">
            <li>Use pseudonyms or case codes on display; minimize direct patient identifiers.</li>
            <li>Automatic session timeout and logout apply after inactivity.</li>
            <li>Passwords and tokens are never stored in local storage.</li>
            <li>Do not transmit MRI data or patient metadata to third-party analytics.</li>
          </ul>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" id="close-privacy-modal">Close</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#close-privacy-modal').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  });
}

  Object.defineProperty(exports, 'renderLoginPage', { enumerable: true, get: () => renderLoginPage });

  };
  __modules['./pages/modelInfo.js'] = function (exports, __req, module) {
const { APP_META, EVALUATION_RESULTS } = __req('./data.js');
const { state, navigate, getActiveModel } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } = __req('./components.js');

function renderAucForestSvg(models) {
  const w = 560;
  const rowH = 28;
  const topPad = 28;
  const botPad = 34;
  const leftPad = 195;
  const rightPad = 56;
  const plotW = w - leftPad - rightPad;
  const h = topPad + models.length * rowH + botPad;
  const minX = 0.45;
  const maxX = 1.0;
  const toX = (val) => leftPad + ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX)) * plotW;

  const ticks = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;" role="img" aria-label="ROC-AUC and 95% confidence interval forest plot">
      ${ticks
        .map((t) => {
          const x = toX(t);
          return `
            <line x1="${x.toFixed(1)}" y1="${topPad - 8}" x2="${x.toFixed(1)}" y2="${h - botPad}" stroke="${t === 0.5 ? '#94A3B8' : 'rgba(17,35,88,0.08)'}" stroke-dasharray="${t === 0.5 ? '4,3' : 'none'}" stroke-width="1" />
            <text x="${x.toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="10.5" fill="#526694" font-family="Manrope, sans-serif">${t.toFixed(1)}</text>
          `;
        })
        .join('')}
      ${models
        .map((m, idx) => {
          const y = topPad + idx * rowH + 10;
          const xLo = toX(m.ciLo);
          const xHi = toX(m.ciHi);
          const xMid = toX(m.auc);
          const isFinal = m.key === 'dgr_mri';
          const color = isFinal ? '#6366F1' : m.key === 'knn' ? '#0FA3B1' : '#0192C6';
          return `
            <text x="${leftPad - 10}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="${isFinal ? '700' : '500'}" fill="${isFinal ? '#112358' : '#2B3E6E'}" font-family="Manrope, sans-serif">${escapeHtml(m.label)}</text>
            <line x1="${xLo.toFixed(1)}" y1="${y}" x2="${xHi.toFixed(1)}" y2="${y}" stroke="${color}" stroke-width="${isFinal ? '2.6' : '1.8'}" />
            <line x1="${xLo.toFixed(1)}" y1="${y - 4}" x2="${xLo.toFixed(1)}" y2="${y + 4}" stroke="${color}" stroke-width="1.5" />
            <line x1="${xHi.toFixed(1)}" y1="${y - 4}" x2="${xHi.toFixed(1)}" y2="${y + 4}" stroke="${color}" stroke-width="1.5" />
            <circle cx="${xMid.toFixed(1)}" cy="${y}" r="${isFinal ? '4.6' : '3.6'}" fill="${color}" />
            <text x="${w - rightPad + 8}" y="${y + 4}" font-size="10.5" font-weight="${isFinal ? '700' : '600'}" fill="#112358" font-family="JetBrains Mono, monospace">${m.auc.toFixed(3)}</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

function renderSensSpecChartSvg(models) {
  const topModels = models.slice(0, 7); // 7 ML & Mask classifiers
  const w = 560;
  const rowH = 38;
  const topPad = 32;
  const botPad = 28;
  const leftPad = 195;
  const rightPad = 52;
  const plotW = w - leftPad - rightPad;
  const h = topPad + topModels.length * rowH + botPad;
  const minX = 0.8;
  const maxX = 1.0;
  const toW = (val) => Math.max(2, ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX)) * plotW);

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;" role="img" aria-label="Sensitivity Grade 4 vs Specificity Lower Grade comparison">
      <g transform="translate(${leftPad}, 14)" font-size="10.5" font-family="Manrope, sans-serif" fill="#2B3E6E">
        <rect x="0" y="-8" width="10" height="10" rx="2" fill="#0192C6" />
        <text x="15" y="1">Sensitivity (Grade 4)</text>
        <rect x="145" y="-8" width="10" height="10" rx="2" fill="#7C3AED" />
        <text x="160" y="1">Specificity (Grade 2–3)</text>
      </g>
      ${[0.8, 0.85, 0.9, 0.95, 1.0]
        .map((t) => {
          const x = leftPad + ((t - minX) / (maxX - minX)) * plotW;
          return `
            <line x1="${x.toFixed(1)}" y1="${topPad - 4}" x2="${x.toFixed(1)}" y2="${h - botPad}" stroke="rgba(17,35,88,0.08)" stroke-width="1" />
            <text x="${x.toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#526694" font-family="Manrope, sans-serif">${(t * 100).toFixed(0)}%</text>
          `;
        })
        .join('')}
      ${topModels
        .map((m, idx) => {
          const y = topPad + idx * rowH;
          const wSens = toW(m.sensG4);
          const wSpec = toW(m.specLower);
          const isFinal = m.key === 'dgr_mri';
          return `
            <text x="${leftPad - 10}" y="${y + 15}" text-anchor="end" font-size="11" font-weight="${isFinal ? '700' : '500'}" fill="${isFinal ? '#112358' : '#2B3E6E'}" font-family="Manrope, sans-serif">${escapeHtml(m.label)}</text>
            <rect x="${leftPad}" y="${y + 2}" width="${wSens.toFixed(1)}" height="10" rx="3" fill="#0192C6" opacity="${isFinal ? '1' : '0.82'}" />
            <text x="${(leftPad + wSens + 5).toFixed(1)}" y="${y + 10.5}" font-size="9.5" fill="#112358" font-family="JetBrains Mono, monospace">${(m.sensG4 * 100).toFixed(1)}%</text>
            <rect x="${leftPad}" y="${y + 15}" width="${wSpec.toFixed(1)}" height="10" rx="3" fill="#7C3AED" opacity="${isFinal ? '1' : '0.82'}" />
            <text x="${(leftPad + wSpec + 5).toFixed(1)}" y="${y + 23.5}" font-size="9.5" fill="#112358" font-family="JetBrains Mono, monospace">${(m.specLower * 100).toFixed(1)}%</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

function renderRocAndCalibrationSvg(rocCurves, calCurves) {
  const size = 250;
  const pad = 34;
  const plot = size - pad - 16;
  const ptStr = (pts) =>
    pts
      .map(([x, y]) => `${(pad + x * plot).toFixed(1)},${(pad + (1 - y) * plot).toFixed(1)}`)
      .join(' ');

  return `
    <div class="grid-2" style="margin-bottom:0; gap:16px;">
      <div style="border:1px solid var(--border-subtle); border-radius:12px; padding:12px; background:rgba(255,255,255,0.75);">
        <div style="font-weight:700; font-size:0.88rem; margin-bottom:6px; color:var(--fibonacci-blue);">Out-of-Fold ROC Curves (OOF)</div>
        <svg viewBox="0 0 ${size} ${size}" style="width:100%; height:auto; display:block;" role="img" aria-label="Out-of-fold ROC curves">
          <rect x="${pad}" y="${pad}" width="${plot}" height="${plot}" fill="rgba(212,234,255,0.18)" stroke="rgba(17,35,88,0.12)" />
          <line x1="${pad}" y1="${pad + plot}" x2="${pad + plot}" y2="${pad}" stroke="#94A3B8" stroke-dasharray="4,3" stroke-width="1" />
          <polyline fill="none" stroke="#0FA3B1" stroke-width="1.6" points="${ptStr(rocCurves.knn)}" />
          <polyline fill="none" stroke="#F59E0B" stroke-width="1.6" points="${ptStr(rocCurves.gnb)}" />
          <polyline fill="none" stroke="#6366F1" stroke-width="2.6" points="${ptStr(rocCurves.dgr_mri)}" />
          <text x="${pad + plot / 2}" y="${size - 6}" text-anchor="middle" font-size="9.5" fill="#526694">1 − Specificity (FPR)</text>
          <text x="11" y="${pad + plot / 2}" text-anchor="middle" font-size="9.5" fill="#526694" transform="rotate(-90 11 ${pad + plot / 2})">Sensitivity (G4)</text>
          <g transform="translate(${pad + 62}, ${pad + plot - 48})" font-size="8.8" font-family="Manrope, sans-serif">
            <rect x="-4" y="-10" width="136" height="44" rx="5" fill="rgba(255,255,255,0.9)" stroke="rgba(17,35,88,0.1)" />
            <line x1="2" y1="-2" x2="14" y2="-2" stroke="#6366F1" stroke-width="2.5" /><text x="18" y="1" fill="#112358" font-weight="700">DGR-MRI (0.979)</text>
            <line x1="2" y1="11" x2="14" y2="11" stroke="#0FA3B1" stroke-width="1.8" /><text x="18" y="14" fill="#2B3E6E">KNN (0.961)</text>
            <line x1="2" y1="24" x2="14" y2="24" stroke="#F59E0B" stroke-width="1.8" /><text x="18" y="27" fill="#2B3E6E">Naive Bayes (0.958)</text>
          </g>
        </svg>
      </div>

      <div style="border:1px solid var(--border-subtle); border-radius:12px; padding:12px; background:rgba(255,255,255,0.75);">
        <div style="font-weight:700; font-size:0.88rem; margin-bottom:6px; color:var(--fibonacci-blue);">DGR-MRI Calibration (Raw vs. Recalibrated)</div>
        <svg viewBox="0 0 ${size} ${size}" style="width:100%; height:auto; display:block;" role="img" aria-label="Calibration curve before and after logistic recalibration">
          <rect x="${pad}" y="${pad}" width="${plot}" height="${plot}" fill="rgba(212,234,255,0.18)" stroke="rgba(17,35,88,0.12)" />
          <line x1="${pad}" y1="${pad + plot}" x2="${pad + plot}" y2="${pad}" stroke="#94A3B8" stroke-dasharray="4,3" stroke-width="1" />
          <polyline fill="none" stroke="#94A3B8" stroke-width="1.6" points="${ptStr(calCurves.raw)}" />
          <polyline fill="none" stroke="#0192C6" stroke-width="2.4" points="${ptStr(calCurves.recal)}" />
          ${calCurves.recal
            .map(([x, y]) => `<circle cx="${(pad + x * plot).toFixed(1)}" cy="${(pad + (1 - y) * plot).toFixed(1)}" r="2.6" fill="#0192C6" />`)
            .join('')}
          <text x="${pad + plot / 2}" y="${size - 6}" text-anchor="middle" font-size="9.5" fill="#526694">Predicted Grade 4 Probability</text>
          <text x="11" y="${pad + plot / 2}" text-anchor="middle" font-size="9.5" fill="#526694" transform="rotate(-90 11 ${pad + plot / 2})">Observed Grade 4</text>
          <g transform="translate(${pad + 8}, ${pad + 14})" font-size="8.8" font-family="Manrope, sans-serif">
            <rect x="-4" y="-10" width="138" height="32" rx="5" fill="rgba(255,255,255,0.9)" stroke="rgba(17,35,88,0.1)" />
            <line x1="2" y1="-1" x2="14" y2="-1" stroke="#94A3B8" stroke-width="1.8" /><text x="18" y="2" fill="#526694">Raw (Brier 0.0449)</text>
            <line x1="2" y1="12" x2="14" y2="12" stroke="#0192C6" stroke-width="2.4" /><text x="18" y="15" fill="#112358" font-weight="700">Recalibrated (0.0434)</text>
          </g>
        </svg>
      </div>
    </div>
  `;
}

function renderFeatureImportanceBars(features) {
  const maxImp = Math.max(...features.map((f) => f.finalImp), 0.1);
  return `
    <div style="display:flex; flex-direction:column; gap:8px;">
      ${features
        .map((f) => {
          const pct = Math.min(100, (f.finalImp / maxImp) * 100);
          const isMask = f.feature.startsWith('lbl__');
          return `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:3px;">
                <code style="color:var(--fibonacci-blue); font-weight:600;">${escapeHtml(f.feature)}</code>
                <span style="font-family:var(--font-mono); font-size:0.78rem; color:var(--text-muted);">${f.finalImp.toFixed(4)} <span style="opacity:0.75;">(CV: ${f.cvImp.toFixed(4)})</span></span>
              </div>
              <div style="height:8px; background:rgba(17,35,88,0.07); border-radius:999px; overflow:hidden;">
                <div style="width:${pct.toFixed(1)}%; height:100%; border-radius:999px; background:${isMask ? 'linear-gradient(90deg, #7C3AED, #6366F1)' : 'linear-gradient(90deg, #0FA3B1, #0192C6)'};"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderModelInfoPage(root) {
  const activeModel = getActiveModel();
  const ev = EVALUATION_RESULTS;
  const dgr = ev.models[0];
  const cm = ev.confusionMatrixDgrMri;

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">About DGR-MRI &amp; Evaluation Results</h1>
        <span class="badge badge-active-lemon">Active Model: ${escapeHtml(activeModel.id)}</span>
      </div>
      <button type="button" class="btn btn-outline" id="model-back-dashboard-btn">Back to Dashboard</button>
    </div>

    <section class="grid-4" aria-label="FinalModelKpiGrid">
      <div class="summary-card" style="cursor:default;">
        <span class="summary-card-label">ROC-AUC (5×10 Nested CV)</span>
        <span class="summary-card-value">${dgr.auc.toFixed(3)}</span>
        <span style="font-size:0.82rem; color:var(--text-muted);">95% CI: ${dgr.ciLo.toFixed(3)}–${dgr.ciHi.toFixed(3)} (p &lt; 0.005)</span>
      </div>
      <div class="summary-card" style="cursor:default;">
        <span class="summary-card-label">Sensitivity (Grade 4)</span>
        <span class="summary-card-value">${(dgr.sensG4 * 100).toFixed(1)}%</span>
        <span style="font-size:0.82rem; color:var(--text-muted);">n = ${ev.cohort.nGrade4} WHO CNS Grade 4</span>
      </div>
      <div class="summary-card" style="cursor:default;">
        <span class="summary-card-label">Specificity (Grade 2–3)</span>
        <span class="summary-card-value">${(dgr.specLower * 100).toFixed(1)}%</span>
        <span style="font-size:0.82rem; color:var(--text-muted);">n = ${ev.cohort.nLower} Lower Grade · PR-AUC ${dgr.prAucLower.toFixed(3)}</span>
      </div>
      <div class="summary-card" style="cursor:default;">
        <span class="summary-card-label">Balanced Acc. / Threshold</span>
        <span class="summary-card-value">${(dgr.balAcc * 100).toFixed(1)}%</span>
        <span style="font-size:0.82rem; color:var(--text-muted);">Youden thr_cal ≥ 0.74 · Brier ${dgr.brierRecal.toFixed(4)}</span>
      </div>
    </section>

    <div class="grid-2">
      <section class="card" aria-label="ModelOverviewCard">
        <div class="card-header-row"><h2 style="margin:0;">Model Overview</h2></div>
        <div class="kv-list">
          <div class="kv-key">Final Model</div>
          <div class="kv-val"><strong>${escapeHtml(ev.finalModelMeta.name)}</strong> — <code>${escapeHtml(activeModel.id)}</code></div>

          <div class="kv-key">Hyperparameters</div>
          <div class="kv-val">300 trees, <code>class_weight="balanced"</code>, <code>max_features=${ev.finalModelMeta.maxFeatures}</code>, <code>min_samples_leaf=${ev.finalModelMeta.minSamplesLeaf}</code> (${ev.cohort.nFeatures} features)</div>

          <div class="kv-key">Calibration &amp; Threshold</div>
          <div class="kv-val">Logistic recalibration on OOF logits (slope <code>${ev.finalModelMeta.recalSlope}</code>, intercept <code>${ev.finalModelMeta.recalIntercept}</code>); Youden calibrated threshold <strong>≥ ${ev.finalModelMeta.thrCal.toFixed(2)}</strong> (raw <code>${ev.finalModelMeta.thrRaw}</code>)</div>

          <div class="kv-key">Permutation Test</div>
          <div class="kv-val">Observed AUC <strong>${ev.finalModelMeta.permObservedAuc}</strong> vs. null ${ev.finalModelMeta.permNullMean} ± ${ev.finalModelMeta.permNullSd} (${ev.finalModelMeta.permNullRange}), <strong>${escapeHtml(ev.finalModelMeta.permPValue)}</strong></div>

          <div class="kv-key">Deployment Status</div>
          <div class="kv-val">${renderStatusBadge(activeModel.status)} · Research decision-support prototype</div>
        </div>
      </section>

      <section class="card" aria-label="PredictionTargetCard">
        <div class="card-header-row"><h2 style="margin:0;">Prediction Target &amp; Pipeline</h2></div>
        <div class="kv-list" style="margin-bottom:14px;">
          <div class="kv-key">Class 0 — Lower grade</div>
          <div class="kv-val">WHO CNS Grade 2–3 (<strong>${ev.cohort.nLower}</strong> patients)</div>

          <div class="kv-key">Class 1 — Grade 4</div>
          <div class="kv-val">WHO CNS Grade 4 (<strong>${ev.cohort.nGrade4}</strong> patients)</div>

          <div class="kv-key">Required MRI &amp; Mask</div>
          <div class="kv-val">T1, T1c, T2 (240×240×155, 1 mm isotropic, z-score &gt; 0, <code>binCount=${ev.cohort.binCount}</code>) + tumor mask labels <code>1, 2, 4</code> (FLAIR excluded)</div>
        </div>
        <div class="alert alert-warning" style="margin-bottom:0;">
          <strong>Binary Task &amp; Threshold Notice:</strong> Does not separate Grade 2 from Grade 3. Because Grade 4 prevalence is high (${ev.cohort.nGrade4}/${ev.cohort.nTotal} = 80.2%), the Youden-optimal calibrated threshold is <strong>0.74</strong> rather than 0.50.
        </div>
      </section>
    </div>

    <section class="card" aria-label="ValidationPerformancePanel">
      <div class="card-header-row">
        <h2 style="margin:0;">Nested Cross-Validation Benchmark (11 Models · n = ${ev.cohort.nTotal}, 5×10 Repeats)</h2>
        <span class="badge badge-warning">Internal Nested CV · Patient-Level Grouped</span>
      </div>

      <div class="table-wrap" style="margin-bottom:16px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>AUC</th>
              <th>95% CI</th>
              <th>PR-AUC (G2–3)</th>
              <th>Accuracy</th>
              <th>Sens. (G4)</th>
              <th>Spec. (G2–3)</th>
              <th>Balanced Acc.</th>
              <th>Macro F1</th>
              <th>Brier (Recal)</th>
              <th>ΔAUC vs. DGR-MRI (95% CI)</th>
            </tr>
          </thead>
          <tbody>
            ${ev.models
              .map((m) => {
                const isFinal = m.key === 'dgr_mri';
                const isKnn = m.key === 'knn';
                return `
                  <tr style="${isFinal ? 'background:rgba(99,102,241,0.08);' : ''}">
                    <td>
                      <strong>${escapeHtml(m.label)}</strong>
                      ${isFinal ? '<span class="badge badge-active-lemon" style="margin-left:6px;">Final</span>' : ''}
                      ${isKnn ? '<span class="badge badge-info" style="margin-left:6px;">KNN</span>' : ''}
                    </td>
                    <td><strong>${m.auc.toFixed(4)}</strong></td>
                    <td>${m.ciLo.toFixed(3)}–${m.ciHi.toFixed(3)}</td>
                    <td>${m.prAucLower.toFixed(3)}</td>
                    <td>${(m.accuracy * 100).toFixed(1)}%</td>
                    <td>${(m.sensG4 * 100).toFixed(1)}%</td>
                    <td>${(m.specLower * 100).toFixed(1)}%</td>
                    <td>${(m.balAcc * 100).toFixed(1)}%</td>
                    <td>${m.macroF1.toFixed(3)}</td>
                    <td>${m.brierRecal.toFixed(4)}</td>
                    <td>
                      ${
                        m.deltaAuc === null
                          ? '<span class="badge badge-neutral">Reference</span>'
                          : `<span>+${m.deltaAuc.toFixed(3)} (${escapeHtml(m.deltaCi)}) · <em>${escapeHtml(m.conclusion)}</em></span>`
                      }
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="alert" style="margin-bottom:0;">
        <strong>Statistical Comparison Summary:</strong> DGR-MRI (Extra Trees, AUC 0.9794) achieves significantly higher AUC than Linear SVM (+0.010), Elastic-Net (+0.014), K-Nearest Neighbors (+0.019), Gaussian Naive Bayes (+0.021), and all clinical/volume baselines (+0.138 to +0.486), while its difference against Random Forest (+0.0025) and the 3-mask-proportion Logistic Regression baseline (+0.0035) is not statistically significant.
      </div>
    </section>

    <div class="grid-2">
      <section class="card" aria-label="AucForestChartCard">
        <div class="card-header-row">
          <h2 style="margin:0;">ROC-AUC &amp; 95% Bootstrap CI (All Models)</h2>
        </div>
        ${renderAucForestSvg(ev.models)}
      </section>

      <section class="card" aria-label="SensSpecChartCard">
        <div class="card-header-row">
          <h2 style="margin:0;">Sensitivity (G4) vs. Specificity (G2–3)</h2>
        </div>
        ${renderSensSpecChartSvg(ev.models)}
      </section>
    </div>

    <div class="grid-2">
      <section class="card" aria-label="RocAndCalibrationCard">
        <div class="card-header-row">
          <h2 style="margin:0;">ROC &amp; Calibration Curves (Out-of-Fold)</h2>
        </div>
        ${renderRocAndCalibrationSvg(ev.rocCurves, ev.calibrationDgrMri)}
      </section>

      <section class="card" aria-label="ConfusionMatrixAndFeaturesCard">
        <div class="card-header-row">
          <h2 style="margin:0;">DGR-MRI Confusion Matrix (Avg. Across 10 Repeats)</h2>
        </div>
        <div class="table-wrap" style="margin-bottom:16px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Actual \\ Predicted</th>
                <th>Predicted Lower Grade (G2–3)</th>
                <th>Predicted Grade 4</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Actual Lower Grade (n = 98)</strong></td>
                <td style="background:rgba(16,185,129,0.12);"><strong>${cm.tn.toFixed(1)}</strong> (${cm.specPct.toFixed(1)}% Spec.)</td>
                <td>${cm.fp.toFixed(1)} (6.0%)</td>
              </tr>
              <tr>
                <td><strong>Actual Grade 4 (n = 396)</strong></td>
                <td>${cm.fn.toFixed(1)} (9.2%)</td>
                <td style="background:rgba(1,146,198,0.14);"><strong>${cm.tp.toFixed(1)}</strong> (${cm.sensPct.toFixed(1)}% Sens.)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3 style="margin-bottom:10px;">Top 12 Feature Importances (Extra Trees)</h3>
        ${renderFeatureImportanceBars(ev.topFeatures)}
      </section>
    </div>

    <div class="grid-2">
      <section class="card" aria-label="AblationAuditCard">
        <div class="card-header-row">
          <h2 style="margin:0;">Feature Ablation Audit (3×5 Nested CV)</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Feature Subset</th>
                <th># Features</th>
                <th>Mean AUC ± SD</th>
              </tr>
            </thead>
            <tbody>
              ${ev.ablation
                .map(
                  (a) => `
                <tr>
                  <td>${escapeHtml(a.subset)}</td>
                  <td>${a.nFeatures}</td>
                  <td><strong>${a.auc.toFixed(4)}</strong> ± ${a.sd.toFixed(4)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" aria-label="SubgroupPosthocCard">
        <div class="card-header-row">
          <h2 style="margin:0;">Post-Hoc Subgroup &amp; Diagnostic Subset Performance</h2>
        </div>
        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>WHO 2021 / IDH Subgroup</th>
                <th>n (Grade Mix)</th>
                <th>Correct Proportion (95% CI)</th>
              </tr>
            </thead>
            <tbody>
              ${ev.subgroups
                .map(
                  (sg) => `
                <tr>
                  <td><strong>${escapeHtml(sg.subgroup)}</strong></td>
                  <td>${sg.n} <span style="font-size:0.82rem; color:var(--text-muted);">(${escapeHtml(sg.gradeMix)})</span></td>
                  <td><strong>${(sg.propCorrect * 100).toFixed(1)}%</strong> (${escapeHtml(sg.ci95)})</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Diagnostic Subset Contrast</th>
                <th>n (+/−)</th>
                <th>DGR-MRI AUC (95% CI)</th>
                <th>RF / LBL / SVM</th>
              </tr>
            </thead>
            <tbody>
              ${ev.subsetAuc
                .map(
                  (s) => `
                <tr>
                  <td>${escapeHtml(s.subset)}</td>
                  <td>${s.n} (${escapeHtml(s.posNeg)})</td>
                  <td><strong>${s.dgrAuc.toFixed(3)}</strong> (${escapeHtml(s.dgrCi)})</td>
                  <td>${s.rfAuc.toFixed(3)} / ${s.lblAuc.toFixed(3)} / ${s.svmAuc.toFixed(3)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <section class="card" aria-label="LimitationsPanel">
      <div class="card-header-row"><h2 style="margin:0;">Mandatory Reporting Limitations</h2></div>
      <ul style="padding-left:20px; margin:0;">
        <li style="margin-bottom:8px;"><strong>Post-Comparison Selection:</strong> Extra Trees was selected as the final DGR-MRI model after comparing candidate algorithms on the same cohort, so reported AUC may be slightly optimistic.</li>
        <li style="margin-bottom:8px;"><strong>Equivalent Top Baselines:</strong> Performance advantage over Random Forest (AUC 0.977) and the 3-mask-proportion Logistic Regression model (AUC 0.976) is not statistically significant.</li>
        <li style="margin-bottom:8px;"><strong>Binary Classification Scope:</strong> Classifies Lower Grade (WHO CNS Grade 2–3) vs. Grade 4 only; does not separate Grade 2 from Grade 3.</li>
        <li style="margin-bottom:8px;"><strong>Single-Center &amp; GBM Dominance:</strong> Trained on a single-center 3T cohort (n = 494) without external validation; Grade 4 is predominantly IDH-wildtype glioblastoma (368/396), while IDH-mutant astrocytoma accuracy is lower (78.6%).</li>
        <li style="margin-bottom:8px;"><strong>Mask Dependency &amp; Geometry Assumptions:</strong> Strongest predictors (<code>lbl__frac_2</code>, <code>lbl__frac_4</code>) depend directly on user-supplied multi-label tumor segmentation masks (BraTS convention 1/2/4) and assumed 1 mm isotropic spacing on 240×240×155 volumes.</li>
        <li><strong>Not a Diagnostic Device:</strong> Research decision-support prototype only; never a substitute for histopathology, molecular profiling, or multidisciplinary clinical judgment.</li>
      </ul>
    </section>

    <section class="card" aria-label="ModelVersionHistory">
      <div class="card-header-row"><h2 style="margin:0;">Model Version History &amp; Candidate Registry</h2></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Model ID / Version</th>
              <th>Classifier</th>
              <th>Training Date</th>
              <th>Dataset Version</th>
              <th>Feature Schema</th>
              <th>Threshold / Calibration</th>
              <th>Status</th>
              <th>Change Log</th>
            </tr>
          </thead>
          <tbody>
            ${state.modelVersions
              .map(
                (m) => `
              <tr>
                <td><strong>${escapeHtml(m.id)}</strong></td>
                <td>${escapeHtml(m.classifier)}</td>
                <td>${escapeHtml(m.trainingDate)}</td>
                <td>${escapeHtml(m.datasetVersion)}</td>
                <td>${escapeHtml(m.featureSchemaVersion)}</td>
                <td>${escapeHtml(m.thresholdVersion)}</td>
                <td>${renderStatusBadge(m.status)}</td>
                <td>${escapeHtml(m.changeLog)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card-veiling" aria-label="DocumentationLinks">
      <h2 style="margin-bottom:10px;">Documentation &amp; Repository Artifacts</h2>
      <div class="btn-row">
        <a class="btn btn-primary" href="${escapeHtml(APP_META.repoUrl)}" target="_blank" rel="noopener noreferrer">DGR-MRI Repository (GitHub)</a>
        <button type="button" class="btn btn-outline" id="open-tech-ref-btn">Repository Pipeline &amp; Results Reference</button>
      </div>
    </section>
  `;

  root.innerHTML = renderAppShell(
    [{ label: 'Dashboard', route: 'dashboard' }, { label: 'Model Information' }],
    html
  );
  bindAppShellEvents(root);

  root.querySelector('#model-back-dashboard-btn')?.addEventListener('click', () => navigate('dashboard'));
  root.querySelector('#open-tech-ref-btn')?.addEventListener('click', () => {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-dialog">
          <h3>Repository Pipeline &amp; Evaluation Artifacts</h3>
          <ul style="padding-left:20px; margin-bottom:18px;">
            <li><code>config.py</code> &amp; <code>models.py</code>: Final model <code>dgr_mri</code> (Extra Trees) + comparators (<code>rf</code>, <code>lbl_only</code>, <code>svm</code>, <code>enet</code>, <code>knn</code>, <code>gnb</code>, and clinical baselines).</li>
            <li><code>06_run_models.py</code> &amp; <code>07_evaluate.py</code>: 5×10 patient-grouped nested CV, Youden inner-fold thresholds (including <code>thr_dgr_mri.npy</code>, <code>thr_knn.npy</code>, <code>thr_gnb.npy</code>), <code>summary.csv</code>, and <code>comparison_dgr_vs_lain.csv</code>.</li>
            <li><code>08_permutation_test.py</code> &amp; <code>09_leakage_audit.py</code>: 200-permutation test (<code>p &lt; 0.0050</code>), duplicate check, and feature ablation (<code>audit_ablation.csv</code>).</li>
            <li><code>10_visualisasi.py</code>: Generates 8 evaluation plots in <code>results/figures/</code> (comparison tables, AUC CI, ROC, calibration, confusion matrices, feature importances).</li>
            <li><code>11_train_final_model.py</code> &amp; <code>12_predict.py</code>: Trains locked <code>models/dgr_mri.joblib</code> &amp; <code>dgr_mri_meta.json</code> with calibrated Youden threshold <code>≥ 0.74</code> (<code>0.7361</code>).</li>
          </ul>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" id="close-ref-modal">Close</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#close-ref-modal').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  });
}

  Object.defineProperty(exports, 'renderModelInfoPage', { enumerable: true, get: () => renderModelInfoPage });

  };
  __modules['./pages/mriReview.js'] = function (exports, __req, module) {
const { navigate, getSelectedCase, confirmCaseQC, rejectCaseQC, addToast, notify, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } = __req('./components.js');
const { createMRIViewerComponent } = __req('./mriViewer.js');
const { initNewAnalysisForRevision } = __req('./pages/newAnalysis.js');

function renderMRIReviewPage(root) {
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

  Object.defineProperty(exports, 'renderMRIReviewPage', { enumerable: true, get: () => renderMRIReviewPage });

  };
  __modules['./pages/newAnalysis.js'] = function (exports, __req, module) {
const { state, navigate, saveOrSubmitCase, addToast, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, showConfirmationDialog, escapeHtml } = __req('./components.js');
const { inspectNiftiFile } = __req('./mriViewer.js');

let uploadState = createFreshUploadState();

function createFreshUploadState() {
  return {
    editingExisting: false,
    existingCaseCode: null,
    existingRevision: null,
    dirty: false,
    activeStep: 1,
    form: {
      caseCode: '',
      studyDate: '2026-12-11',
      age: '',
      sex: '',
      clinicalNotes: '',
      dataUseConfirmed: false,
    },
    files: {
      T1: null,
      T1c: null,
      T2: null,
      mask: null,
    },
    errors: [],
    uploadProgress: 0,
  };
}

function initNewAnalysisForRevision(caseObj) {
  uploadState = {
    editingExisting: true,
    existingCaseCode: caseObj.caseCode,
    existingRevision: caseObj.revision,
    dirty: false,
    activeStep: 1,
    form: {
      caseCode: caseObj.caseCode,
      studyDate: caseObj.studyDate || '2026-12-11',
      age: caseObj.age || '',
      sex: caseObj.sex || '',
      clinicalNotes: caseObj.clinicalNotes || '',
      dataUseConfirmed: Boolean(caseObj.dataUseConfirmed),
    },
    files: JSON.parse(JSON.stringify(caseObj.files || { T1: null, T1c: null, T2: null, mask: null })),
    errors: [],
    uploadProgress: 100,
  };
}

function resetNewAnalysisForm() {
  uploadState = createFreshUploadState();
}

function renderNewAnalysisPage(root) {
  if (!hasRole('Radiologist/Doctor')) {
    root.innerHTML = renderAppShell(
      [{ label: 'Dashboard', route: 'dashboard' }, { label: 'New Analysis' }],
      `<div class="alert alert-warning">Hanya role Radiologist/Doctor yang dapat membuat kasus baru dan mengunggah citra MRI.</div>`
    );
    bindAppShellEvents(root);
    return;
  }

  const f = uploadState.files;
  const form = uploadState.form;
  const allFilesPresent = Boolean(f.T1 && f.T1c && f.T2 && f.mask);
  const seqConfirmed = Boolean(
    f.T1?.confirmedSequence === 'T1' &&
    f.T1c?.confirmedSequence === 'T1c' &&
    f.T2?.confirmedSequence === 'T2'
  );
  const canContinue = Boolean(form.caseCode.trim() && form.dataUseConfirmed && allFilesPresent && seqConfirmed);

  const countFiles = ['T1', 'T1c', 'T2', 'mask'].filter((k) => Boolean(f[k])).length;
  uploadState.uploadProgress = Math.round((countFiles / 4) * 100);

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">New Analysis</h1>
        ${
          uploadState.editingExisting
            ? `<span class="badge badge-info">Revision mode: ${escapeHtml(uploadState.existingCaseCode)}</span>`
            : ''
        }
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-secondary btn-sm" id="load-sample-nifti-btn">Muat Contoh Berkas Uji (.nii.gz)</button>
        <button type="button" class="btn btn-outline" id="back-to-dashboard-btn">Back to Dashboard</button>
      </div>
    </div>

    <div class="stepper" aria-label="Stepper">
      <div class="stepper-item ${form.caseCode.trim() && form.dataUseConfirmed ? 'done' : 'active'}">
        <span class="stepper-num">1</span>
        <span>Case Information</span>
      </div>
      <div class="stepper-item ${f.T1 && f.T1c && f.T2 ? 'done' : 'active'}">
        <span class="stepper-num">2</span>
        <span>MRI Sequences (T1, T1c, T2)</span>
      </div>
      <div class="stepper-item ${f.mask ? 'done' : ''}">
        <span class="stepper-num">3</span>
        <span>Segmentation Mask</span>
      </div>
    </div>

    ${
      uploadState.errors.length > 0
        ? `
      <div class="alert alert-danger" role="alert">
        <strong>Validasi Upload:</strong>
        <ul style="margin:6px 0 0 18px;">
          ${uploadState.errors.map((err) => `<li>${escapeHtml(err)}</li>`).join('')}
        </ul>
      </div>
    `
        : ''
    }

    <div class="grid-asymmetric">
      <div>
        <section class="card" aria-label="CaseInformationCard">
          <div class="card-header-row">
            <h2 style="margin:0;">Case Information</h2>
            <span class="badge badge-neutral">Pseudonymous</span>
          </div>

          <div class="grid-2" style="margin-bottom:0;">
            <div class="form-group">
              <label class="form-label" for="case-code-input">Case Code *</label>
              <input id="case-code-input" type="text" class="form-input" value="${escapeHtml(form.caseCode)}" ${uploadState.editingExisting ? 'readonly' : ''} placeholder="Contoh: DGR-2026-0146" />
              <span class="form-hint">Kode unik/pseudonim, wajib. Jangan gunakan nama lengkap, NIK, alamat, atau nomor rekam medis.</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="study-date-input">Study Date</label>
              <input id="study-date-input" type="date" class="form-input" value="${escapeHtml(form.studyDate)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="age-input">Age (opsional)</label>
              <input id="age-input" type="number" min="0" max="120" class="form-input" value="${escapeHtml(form.age)}" placeholder="Opsional untuk model radiomics-only" />
            </div>

            <div class="form-group">
              <label class="form-label" for="sex-selector">Sex (opsional)</label>
              <select id="sex-selector" class="form-select">
                <option value="" ${form.sex === '' ? 'selected' : ''}>Tidak diisi (opsional)</option>
                <option value="Male" ${form.sex === 'Male' ? 'selected' : ''}>Male</option>
                <option value="Female" ${form.sex === 'Female' ? 'selected' : ''}>Female</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="clinical-notes-input">Clinical Notes (opsional)</label>
            <textarea id="clinical-notes-input" class="form-textarea" placeholder="Catatan klinis singkat tanpa identitas langsung pasien">${escapeHtml(form.clinicalNotes)}</textarea>
          </div>

          <label class="checkbox-row">
            <input id="data-use-checkbox" type="checkbox" ${form.dataUseConfirmed ? 'checked' : ''} />
            <span>Konfirmasi bahwa input menggunakan case code/pseudonim tanpa identitas langsung pasien dan telah sesuai untuk pemeriksaan radiologi.</span>
          </label>
        </section>

        <section class="card" aria-label="MRIUploadCard">
          <div class="card-header-row">
            <h2 style="margin:0;">MRI Sequences Upload</h2>
            <span class="badge badge-info">T1 · T1c · T2</span>
          </div>

          <div class="alert" style="margin-bottom:16px;">
            <strong>Sequence Format Guidance:</strong> Target antarmuka upload awal adalah satu file volume NIfTI (<code>.nii</code> atau <code>.nii.gz</code>) untuk masing-masing sekuens T1, T1c, dan T2. FLAIR tidak termasuk dalam konfigurasi repository saat ini.
          </div>

          ${renderSequenceUploadSlot('T1', 'MRI T1', f.T1)}
          ${renderSequenceUploadSlot('T1c', 'MRI T1c (T1-weighted post-contrast)', f.T1c)}
          ${renderSequenceUploadSlot('T2', 'MRI T2', f.T2)}

          <div style="margin-top:16px;">
            <div style="display:flex; justify-content:space-between; font-size:0.9rem; margin-bottom:6px;">
              <span>Upload Progress Indicator</span>
              <span>${countFiles} / 4 berkas dipilih (${uploadState.uploadProgress}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${uploadState.uploadProgress}%;"></div>
            </div>
          </div>
        </section>

        <section class="card" aria-label="SegmentationUploadCard">
          <div class="card-header-row">
            <h2 style="margin:0;">Tumor Segmentation Mask</h2>
            <span class="badge badge-neutral">Labelmap 1, 2, 4</span>
          </div>

          <div class="alert alert-warning" style="margin-bottom:16px;">
            <strong>Mask Label Scheme Notice:</strong> Pipeline repository memakai nilai label mask <code>1</code>, <code>2</code>, dan <code>4</code> (<code>lbl__frac_*</code>). Arti semantik label disebut belum dikonfirmasi pada README repository. Mask biner <code>0/1</code> tidak boleh otomatis diterima sebagai ekuivalen mask <code>0/1/2/4</code>.
          </div>

          <div class="upload-slot" data-drop-slot="mask">
            <div class="upload-slot-header">
              <div>
                <strong>TumorMaskUploadSlot</strong>
                <div style="font-size:0.88rem; color:var(--text-muted);">Satu file NIfTI labelmap (.nii atau .nii.gz) dengan geometri sama dengan MRI.</div>
              </div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Pilih File
                <input type="file" hidden accept=".nii,.nii.gz,.gz,.dcm" data-file-slot="mask" />
              </label>
            </div>
            ${
              f.mask
                ? `
              <div class="file-summary-box">
                <div><strong>SelectedMaskSummary:</strong> ${escapeHtml(f.mask.name)} (${escapeHtml(f.mask.sizeMB)} MB · ${escapeHtml(f.mask.format)})</div>
                <div style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                  Geometri: ${escapeHtml(f.mask.dimensions || '240 × 240 × 155')} · ${f.mask.isBinaryWarning ? 'Terdeteksi label biner 0/1 (warning QC)' : 'Label 1, 2, 4 terdeteksi'}
                </div>
              </div>
            `
                : `<div style="font-size:0.9rem; color:var(--text-muted);">Drag &amp; drop file mask di area ini atau klik Pilih File.</div>`
            }
          </div>
        </section>
      </div>

      <aside>
        <section class="card-veiling" aria-label="UploadRequirementsPanel">
          <h2 style="margin-bottom:14px;">Upload Requirements</h2>

          <div class="card" style="padding:16px; margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:8px;">Required Sequences Checklist</div>
            <div>${f.T1 ? '[✓]' : '[ ]'} MRI T1 ${f.T1?.confirmedSequence === 'T1' ? '(identitas dikonfirmasi)' : ''}</div>
            <div>${f.T1c ? '[✓]' : '[ ]'} MRI T1c ${f.T1c?.confirmedSequence === 'T1c' ? '(identitas dikonfirmasi)' : ''}</div>
            <div>${f.T2 ? '[✓]' : '[ ]'} MRI T2 ${f.T2?.confirmedSequence === 'T2' ? '(identitas dikonfirmasi)' : ''}</div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:8px;">Required Mask Checklist</div>
            <div>${f.mask ? '[✓]' : '[ ]'} Tumor segmentation mask (bukan segmentasi otomatis DGR-MRI)</div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:6px;">Supported Format Notice</div>
            <div style="font-size:0.92rem; color:var(--text-muted);">
              Format target: NIfTI (<code>.nii</code> / <code>.nii.gz</code>). Upload DICOM langsung belum diaktifkan sebelum modul DICOM ingestion/conversion dan validasi urutan sekuens diuji.
            </div>
          </div>

          <div class="card" style="padding:16px; margin-bottom:18px;">
            <div style="font-weight:600; margin-bottom:6px;">Privacy &amp; De-identification Notice</div>
            <div style="font-size:0.92rem; color:var(--text-muted);">
              Jangan meminta atau memasukkan nama lengkap, NIK, alamat, atau nomor rekam medis. File disimpan di storage privat, bukan folder publik.
            </div>
          </div>

          <div class="btn-row" style="flex-direction:column; align-items:stretch;">
            <button type="button" class="btn btn-primary" id="continue-review-btn" ${canContinue ? '' : 'disabled'}>
              Continue to Review
            </button>
            <button type="button" class="btn btn-secondary" id="save-draft-btn">
              Save as Draft
            </button>
            <button type="button" class="btn btn-outline" id="cancel-upload-btn">
              Cancel
            </button>
          </div>
        </section>
      </aside>
    </div>
  `;

  root.innerHTML = renderAppShell(
    [
      { label: 'Dashboard', route: 'dashboard' },
      { label: 'New Analysis' },
    ],
    html
  );
  bindAppShellEvents(root);
  bindUploadEvents(root);
}

function renderSequenceUploadSlot(slotKey, label, fileObj) {
  return `
    <div class="upload-slot" data-drop-slot="${slotKey}">
      <div class="upload-slot-header">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <div style="font-size:0.88rem; color:var(--text-muted);">Drag &amp; drop atau pilih file .nii / .nii.gz</div>
        </div>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          Pilih File
          <input type="file" hidden accept=".nii,.nii.gz,.gz,.dcm" data-file-slot="${slotKey}" />
        </label>
      </div>
      ${
        fileObj
          ? `
        <div class="file-summary-box">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <span><strong>${escapeHtml(fileObj.name)}</strong> (${escapeHtml(fileObj.sizeMB)} MB · ${escapeHtml(fileObj.format)})</span>
            <span>${escapeHtml(fileObj.dimensions || '240 × 240 × 155')} · ${escapeHtml(fileObj.voxelSpacing || '1.0 × 1.0 × 1.0 mm')}</span>
          </div>
          <label class="checkbox-row" style="margin:10px 0 0 0;">
            <input type="checkbox" data-confirm-seq="${slotKey}" ${fileObj.confirmedSequence === slotKey ? 'checked' : ''} />
            <span>Konfirmasi bahwa berkas ini benar sekuens <strong>${slotKey}</strong> (jangan hanya mengandalkan nama file).</span>
          </label>
        </div>
      `
          : ''
      }
    </div>
  `;
}

async function handleSelectedFile(slotKey, file, root) {
  uploadState.errors = [];
  if (!file) return;

  const lower = file.name.toLowerCase();
  if (lower.endsWith('.dcm') || lower.endsWith('.dicom')) {
    uploadState.errors.push(
      `Incompatible format (${file.name}): format DICOM belum didukung langsung sebelum modul konversi dan validasi sekuens tersedia.`
    );
    renderNewAnalysisPage(root);
    return;
  }

  const inspection = await inspectNiftiFile(file);
  if (!inspection.validExtension) {
    uploadState.errors.push(
      `Unsupported file type (${file.name}): format target yang disepakati adalah .nii atau .nii.gz.`
    );
    renderNewAnalysisPage(root);
    return;
  }
  if (inspection.corrupted) {
    uploadState.errors.push(
      `Corrupted file (${file.name}): file kosong atau tidak dapat dibaca; silakan ekspor ulang file.`
    );
    renderNewAnalysisPage(root);
    return;
  }

  uploadState.dirty = true;
  uploadState.files[slotKey] = {
    name: file.name,
    sizeMB: (file.size / (1024 * 1024)).toFixed(2),
    format: lower.endsWith('.nii.gz') ? '.nii.gz' : '.nii',
    dimensions: inspection.dimensions,
    voxelSpacing: inspection.voxelSpacing,
    confirmedSequence: slotKey === 'mask' ? undefined : slotKey,
    readable: true,
    isBinaryWarning: slotKey === 'mask' && lower.includes('binary'),
  };

  renderNewAnalysisPage(root);
}

function bindUploadEvents(root) {
  root.querySelector('#case-code-input')?.addEventListener('input', (e) => {
    uploadState.form.caseCode = e.target.value;
    uploadState.dirty = true;
  });
  root.querySelector('#study-date-input')?.addEventListener('change', (e) => {
    uploadState.form.studyDate = e.target.value;
    uploadState.dirty = true;
  });
  root.querySelector('#age-input')?.addEventListener('input', (e) => {
    uploadState.form.age = e.target.value;
    uploadState.dirty = true;
  });
  root.querySelector('#sex-selector')?.addEventListener('change', (e) => {
    uploadState.form.sex = e.target.value;
    uploadState.dirty = true;
  });
  root.querySelector('#clinical-notes-input')?.addEventListener('input', (e) => {
    uploadState.form.clinicalNotes = e.target.value;
    uploadState.dirty = true;
  });
  root.querySelector('#data-use-checkbox')?.addEventListener('change', (e) => {
    uploadState.form.dataUseConfirmed = e.target.checked;
    uploadState.dirty = true;
    renderNewAnalysisPage(root);
  });

  root.querySelectorAll('[data-file-slot]').forEach((input) => {
    input.addEventListener('change', (e) => {
      handleSelectedFile(input.dataset.fileSlot, e.target.files?.[0], root);
    });
  });

  root.querySelectorAll('[data-drop-slot]').forEach((box) => {
    box.addEventListener('dragover', (e) => {
      e.preventDefault();
      box.classList.add('drag-over');
    });
    box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
    box.addEventListener('drop', (e) => {
      e.preventDefault();
      box.classList.remove('drag-over');
      const file = e.dataTransfer?.files?.[0];
      handleSelectedFile(box.dataset.dropSlot, file, root);
    });
  });

  root.querySelectorAll('[data-confirm-seq]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const k = chk.dataset.confirmSeq;
      if (uploadState.files[k]) {
        uploadState.files[k].confirmedSequence = e.target.checked ? k : '';
        renderNewAnalysisPage(root);
      }
    });
  });

  root.querySelector('#load-sample-nifti-btn')?.addEventListener('click', () => {
    const code = uploadState.form.caseCode.trim() || `DGR-2026-0${Math.floor(150 + Math.random() * 800)}`;
    uploadState.form.caseCode = code;
    uploadState.form.dataUseConfirmed = true;
    uploadState.dirty = true;
    uploadState.errors = [];
    uploadState.files = {
      T1: { name: `${code}_T1.nii.gz`, sizeMB: '28.10', format: '.nii.gz', dimensions: '240 × 240 × 155', voxelSpacing: '1.0 × 1.0 × 1.0 mm', confirmedSequence: 'T1', readable: true },
      T1c: { name: `${code}_T1c.nii.gz`, sizeMB: '28.65', format: '.nii.gz', dimensions: '240 × 240 × 155', voxelSpacing: '1.0 × 1.0 × 1.0 mm', confirmedSequence: 'T1c', readable: true },
      T2: { name: `${code}_T2.nii.gz`, sizeMB: '27.90', format: '.nii.gz', dimensions: '240 × 240 × 155', voxelSpacing: '1.0 × 1.0 × 1.0 mm', confirmedSequence: 'T2', readable: true },
      mask: { name: `${code}_mask.nii.gz`, sizeMB: '1.85', format: '.nii.gz', dimensions: '240 × 240 × 155', voxelSpacing: '1.0 × 1.0 × 1.0 mm', readable: true, isBinaryWarning: false },
    };
    renderNewAnalysisPage(root);
  });

  function validateForSubmit(isDraft) {
    const errs = [];
    const code = uploadState.form.caseCode.trim();
    if (!code) {
      errs.push('Case code wajib diisi.');
    } else if (!uploadState.editingExisting && state.cases.some((c) => c.caseCode.toLowerCase() === code.toLowerCase())) {
      errs.push(`Duplicate case code (${code}): silakan buka kasus yang sudah ada atau gunakan kode berbeda.`);
    }

    if (!isDraft) {
      const missing = ['T1', 'T1c', 'T2'].filter((k) => !uploadState.files[k]);
      if (missing.length > 0) {
        errs.push(`Missing sequence: sekuens berikut belum diunggah: ${missing.join(', ')}.`);
      }
      if (!uploadState.files.mask) {
        errs.push('Missing segmentation mask: tumor segmentation mask wajib diunggah.');
      }
      if (!uploadState.form.dataUseConfirmed) {
        errs.push('Konfirmasi data penggunaan pseudonim wajib dicentang.');
      }
    }
    return errs;
  }

  root.querySelector('#save-draft-btn')?.addEventListener('click', () => {
    const errs = validateForSubmit(true);
    if (errs.length > 0) {
      uploadState.errors = errs;
      renderNewAnalysisPage(root);
      return;
    }
    const saved = saveOrSubmitCase({
      form: uploadState.form,
      files: uploadState.files,
      mode: 'draft',
      existingCaseCode: uploadState.existingCaseCode,
      existingRevision: uploadState.existingRevision,
    });
    uploadState.dirty = false;
    addToast(`Draft ${saved.caseCode} disimpan.`);
    navigate('case-detail', { caseCode: saved.caseCode, revision: saved.revision });
  });

  root.querySelector('#continue-review-btn')?.addEventListener('click', () => {
    const errs = validateForSubmit(false);
    if (errs.length > 0) {
      uploadState.errors = errs;
      renderNewAnalysisPage(root);
      return;
    }
    const saved = saveOrSubmitCase({
      form: uploadState.form,
      files: uploadState.files,
      mode: 'review',
      existingCaseCode: uploadState.existingCaseCode,
      existingRevision: uploadState.existingRevision,
    });
    uploadState.dirty = false;
    navigate('mri-review', { caseCode: saved.caseCode, revision: saved.revision });
  });

  function handleCancel() {
    if (uploadState.dirty) {
      showConfirmationDialog({
        title: 'Batalkan Pengisian?',
        message: 'Terdapat perubahan yang belum disimpan. Kembali ke Dashboard?',
        confirmLabel: 'Kembali ke Dashboard',
        onConfirm: () => {
          resetNewAnalysisForm();
          navigate('dashboard');
        },
      });
    } else {
      navigate('dashboard');
    }
  }

  root.querySelector('#cancel-upload-btn')?.addEventListener('click', handleCancel);
  root.querySelector('#back-to-dashboard-btn')?.addEventListener('click', handleCancel);
}

  Object.defineProperty(exports, 'initNewAnalysisForRevision', { enumerable: true, get: () => initNewAnalysisForRevision });
  Object.defineProperty(exports, 'resetNewAnalysisForm', { enumerable: true, get: () => resetNewAnalysisForm });
  Object.defineProperty(exports, 'renderNewAnalysisPage', { enumerable: true, get: () => renderNewAnalysisPage });

  };
  __modules['./pages/processing.js'] = function (exports, __req, module) {
const { PIPELINE_STEPS } = __req('./data.js');
const { navigate, getSelectedCase, advanceProcessingNow, confirmCaseQC, startPipelineSimulation, addToast } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } = __req('./components.js');

function renderProcessingPage(root) {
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

  Object.defineProperty(exports, 'renderProcessingPage', { enumerable: true, get: () => renderProcessingPage });

  };
  __modules['./pages/results.js'] = function (exports, __req, module) {
const { state, navigate, getSelectedCase, recordAuditEvent, addToast, notify, hasRole } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } = __req('./components.js');
const { createMRIViewerComponent } = __req('./mriViewer.js');

function renderResultsPage(root) {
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

function downloadCaseReport(c) {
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

  Object.defineProperty(exports, 'renderResultsPage', { enumerable: true, get: () => renderResultsPage });
  Object.defineProperty(exports, 'downloadCaseReport', { enumerable: true, get: () => downloadCaseReport });

  };
  __modules['./pages/settingsAdmin.js'] = function (exports, __req, module) {
const { DEPLOYMENT_VALIDATION_CHECKLIST } = __req('./data.js');
const { state, hasRole, getActiveModel, recordAuditEvent, addToast, notify, logout } = __req('./state.js');
const { renderAppShell, bindAppShellEvents, renderStatusBadge, showConfirmationDialog, escapeHtml } = __req('./components.js');

let auditSearch = '';
let auditCategoryFilter = 'All';

function renderSettingsAdminPage(root) {
  const isAdmin = hasRole('Administrator');
  const isAuditor = !hasRole('Radiologist/Doctor');
  const isAdminOrAuditor = isAdmin || isAuditor;

  let activeTab = state.settingsTab || 'MyProfileTab';
  if (['UserManagementTab', 'ModelManagementTab', 'DataRetentionTab'].includes(activeTab) && !isAdmin) {
    activeTab = 'MyProfileTab';
  }
  if (activeTab === 'AuditLogTab' && !isAdminOrAuditor) {
    activeTab = 'MyProfileTab';
  }
  state.settingsTab = activeTab;

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">Settings &amp; Administration</h1>
        <span class="badge badge-info">${escapeHtml(state.currentUser.role)}</span>
      </div>
    </div>

    <div class="tab-nav" role="tablist" aria-label="SettingsTabNavigation">
      <button type="button" class="tab-btn ${activeTab === 'MyProfileTab' ? 'active' : ''}" data-settings-tab="MyProfileTab">My Profile</button>
      <button type="button" class="tab-btn ${activeTab === 'SecurityTab' ? 'active' : ''}" data-settings-tab="SecurityTab">Security</button>
      ${
        isAdmin
          ? `<button type="button" class="tab-btn ${activeTab === 'UserManagementTab' ? 'active' : ''}" data-settings-tab="UserManagementTab">User Management</button>
             <button type="button" class="tab-btn ${activeTab === 'ModelManagementTab' ? 'active' : ''}" data-settings-tab="ModelManagementTab">Model Management</button>`
          : ''
      }
      ${
        isAdminOrAuditor
          ? `<button type="button" class="tab-btn ${activeTab === 'AuditLogTab' ? 'active' : ''}" data-settings-tab="AuditLogTab">Audit Log</button>`
          : ''
      }
      ${
        isAdmin
          ? `<button type="button" class="tab-btn ${activeTab === 'DataRetentionTab' ? 'active' : ''}" data-settings-tab="DataRetentionTab">Data Retention</button>`
          : ''
      }
    </div>

    ${renderSettingsTabContent(activeTab, isAdmin, isAdminOrAuditor)}
  `;

  root.innerHTML = renderAppShell(
    [{ label: 'Dashboard', route: 'dashboard' }, { label: 'Settings & Administration' }],
    html
  );
  bindAppShellEvents(root);
  bindSettingsEvents(root);
}

function renderSettingsTabContent(activeTab, isAdmin, isAdminOrAuditor) {
  const user = state.currentUser;

  if (activeTab === 'MyProfileTab') {
    return `
      <section class="card" aria-label="MyProfileTabContent">
        <div class="card-header-row"><h2 style="margin:0;">My Profile</h2></div>
        <form id="profile-form">
          <div class="form-group">
            <label class="form-label" for="profile-display-name">Display Name</label>
            <input id="profile-display-name" type="text" class="form-input" value="${escapeHtml(user.displayName)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Professional Role</label>
            <input type="text" class="form-input" value="${escapeHtml(user.role)}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-dept">Organization / Department</label>
            <input id="profile-dept" type="text" class="form-input" value="${escapeHtml(user.department)}" />
          </div>
          <button type="submit" class="btn btn-primary">Save Profile</button>
        </form>
      </section>
    `;
  }

  if (activeTab === 'SecurityTab') {
    return `
      <div class="grid-2">
        <section class="card" aria-label="ChangePasswordForm">
          <div class="card-header-row"><h2 style="margin:0;">Change Password</h2></div>
          <form id="change-password-form">
            <div class="form-group">
              <label class="form-label" for="curr-pw">Current Password</label>
              <input id="curr-pw" type="password" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-pw">New Password</label>
              <input id="new-pw" type="password" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="conf-pw">Confirm New Password</label>
              <input id="conf-pw" type="password" class="form-input" required />
            </div>
            <button type="submit" class="btn btn-primary">Update Password</button>
          </form>
        </section>

        <section class="card" aria-label="ActiveSessionsList">
          <div class="card-header-row">
            <h2 style="margin:0;">Active Sessions</h2>
            <button type="button" class="btn btn-danger btn-sm" id="logout-all-sessions-btn">Logout All Sessions</button>
          </div>
          ${state.sessions
            .map(
              (s) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--veiling-waterfalls);">
              <div>
                <div style="font-weight:600;">${escapeHtml(s.device)} ${s.current ? '<span class="badge badge-active-lemon">Current</span>' : ''}</div>
                <div style="font-size:0.88rem; color:var(--text-muted);">IP: ${escapeHtml(s.ip)} · Started: ${escapeHtml(s.startedAt)}</div>
              </div>
              ${
                !s.current
                  ? `<button type="button" class="btn btn-outline btn-sm" data-revoke-session="${escapeHtml(s.id)}">Revoke</button>`
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </section>
      </div>
    `;
  }

  if (activeTab === 'UserManagementTab' && isAdmin) {
    return `
      <section class="card" aria-label="UserManagementTabContent">
        <div class="card-header-row">
          <h2 style="margin:0;">User Management</h2>
          <button type="button" class="btn btn-primary btn-sm" id="invite-user-btn">Invite User</button>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Display Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.users
                .map(
                  (u) => `
                <tr>
                  <td><strong>${escapeHtml(u.displayName)}</strong></td>
                  <td>${escapeHtml(u.email)}</td>
                  <td>${escapeHtml(u.department)}</td>
                  <td>
                    <select class="form-select" style="min-width:170px;" data-user-role="${escapeHtml(u.id)}" ${u.id === state.currentUser.id ? 'disabled' : ''}>
                      <option value="Radiologist/Doctor" ${u.role === 'Radiologist/Doctor' ? 'selected' : ''}>Radiologist/Doctor</option>
                      <option value="Administrator" ${u.role === 'Administrator' ? 'selected' : ''}>Administrator</option>
                      <option value="Auditor" ${u.role === 'Auditor' ? 'selected' : ''}>Auditor</option>
                    </select>
                  </td>
                  <td>${renderStatusBadge(u.active ? 'Active' : 'Inactive')}</td>
                  <td>
                    <div class="btn-row" style="gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-user="${escapeHtml(u.id)}" ${u.id === state.currentUser.id ? 'disabled' : ''}>
                        ${u.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" data-reset-access="${escapeHtml(u.id)}">Reset Access</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  if (activeTab === 'ModelManagementTab' && isAdmin) {
    const activeModel = getActiveModel();
    return `
      <section class="card-veiling" aria-label="ActiveModelSummary">
        <div class="card-header-row">
          <h2 style="margin:0;">Active Model Summary</h2>
          ${renderStatusBadge(activeModel.status)}
        </div>
        <div class="kv-list">
          <div class="kv-key">Active Model Version</div><div class="kv-val"><strong>${escapeHtml(activeModel.id)}</strong> (${escapeHtml(activeModel.classifier)})</div>
          <div class="kv-key">Preprocessing Version</div><div class="kv-val">${escapeHtml(activeModel.preprocessingVersion)}</div>
          <div class="kv-key">Feature Schema Version</div><div class="kv-val">${escapeHtml(activeModel.featureSchemaVersion)}</div>
          <div class="kv-key">Threshold / Calibration</div><div class="kv-val">${escapeHtml(activeModel.thresholdVersion)}</div>
        </div>
      </section>

      <section class="card" aria-label="ModelArtifactUpload">
        <div class="card-header-row"><h2 style="margin:0;">Model Artifact Upload (Restricted)</h2></div>
        <p style="font-size:0.93rem; color:var(--text-muted);">
          Menyimpan model artifact, preprocessing, feature schema, threshold, calibration, dan dependency version sebagai satu paket versi. Tidak tersedia kontrol untuk mengubah threshold produksi secara bebas tanpa proses validasi dan persetujuan.
        </p>
        <div class="btn-row">
          <input type="file" id="model-artifact-file" class="form-input" style="max-width:340px;" />
          <button type="button" class="btn btn-secondary" id="register-artifact-btn">Daftarkan Paket Versi (Testing)</button>
        </div>
      </section>

      <section class="card" aria-label="ModelVersionTable">
        <div class="card-header-row"><h2 style="margin:0;">Model Versions &amp; Deployment Validation Checklist</h2></div>
        <div class="table-wrap" style="margin-bottom:20px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Model Version</th>
                <th>Classifier</th>
                <th>Status</th>
                <th>Checklist</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.modelVersions
                .map((m) => {
                  const passedCount = DEPLOYMENT_VALIDATION_CHECKLIST.filter((c) => m.checklist[c.id]).length;
                  return `
                  <tr>
                    <td><strong>${escapeHtml(m.id)}</strong></td>
                    <td>${escapeHtml(m.classifier)}</td>
                    <td>${renderStatusBadge(m.status)}</td>
                    <td>${passedCount} / ${DEPLOYMENT_VALIDATION_CHECKLIST.length}</td>
                    <td>
                      <div class="btn-row" style="gap:6px;">
                        ${
                          m.status !== 'Active'
                            ? `<button type="button" class="btn btn-primary btn-sm" data-activate-model="${escapeHtml(m.id)}">Activate</button>`
                            : ''
                        }
                        ${
                          m.status !== 'Retired'
                            ? `<button type="button" class="btn btn-outline btn-sm" data-retire-model="${escapeHtml(m.id)}" ${m.status === 'Active' ? 'disabled' : ''}>Retire</button>`
                            : ''
                        }
                        <button type="button" class="btn btn-secondary btn-sm" data-inspect-checklist="${escapeHtml(m.id)}">Checklist</button>
                      </div>
                    </td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  if (activeTab === 'AuditLogTab' && isAdminOrAuditor) {
    const categories = ['All', ...new Set(state.auditLog.map((a) => a.category))];
    const filteredAudit = state.auditLog.filter((a) => {
      if (auditCategoryFilter !== 'All' && a.category !== auditCategoryFilter) return false;
      if (
        auditSearch &&
        !a.caseCode.toLowerCase().includes(auditSearch.toLowerCase()) &&
        !a.user.toLowerCase().includes(auditSearch.toLowerCase()) &&
        !a.action.toLowerCase().includes(auditSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return `
      <section class="card" aria-label="AuditLogTabContent">
        <div class="card-header-row">
          <h2 style="margin:0;">Audit Log</h2>
          <button type="button" class="btn btn-outline btn-sm" id="export-audit-btn">Export Audit Log (CSV)</button>
        </div>

        <div class="grid-2" style="margin-bottom:16px;">
          <div>
            <label class="form-label" for="audit-search-input">Search Audit Event</label>
            <input id="audit-search-input" type="text" class="form-input" value="${escapeHtml(auditSearch)}" placeholder="User, case code, atau tindakan..." />
          </div>
          <div>
            <label class="form-label" for="audit-cat-filter">Event Category</label>
            <select id="audit-cat-filter" class="form-select">
              ${categories.map((cat) => `<option value="${escapeHtml(cat)}" ${auditCategoryFilter === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Category</th>
                <th>User</th>
                <th>Role</th>
                <th>Case Code</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAudit
                .map(
                  (ev) => `
                <tr>
                  <td>${escapeHtml(ev.timestamp)}</td>
                  <td><code>${escapeHtml(ev.category)}</code></td>
                  <td>${escapeHtml(ev.user)}</td>
                  <td>${escapeHtml(ev.role)}</td>
                  <td>${escapeHtml(ev.caseCode)}</td>
                  <td>${escapeHtml(ev.action)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  if (activeTab === 'DataRetentionTab' && isAdmin) {
    const rp = state.retentionPolicy;
    return `
      <div class="grid-2">
        <section class="card" aria-label="RetentionPolicySummary and StorageUsageSummary">
          <div class="card-header-row"><h2 style="margin:0;">Retention Policy &amp; Storage Usage</h2></div>
          <div class="kv-list" style="margin-bottom:18px;">
            <div class="kv-key">Active Retention Period</div><div class="kv-val">${rp.activeRetentionDays} hari</div>
            <div class="kv-key">Auto-Archive Policy</div><div class="kv-val">${rp.archiveAfterDays} hari</div>
            <div class="kv-key">Storage Usage</div><div class="kv-val">${rp.storageUsedGB} GB / ${rp.storageQuotaGB} GB</div>
          </div>

          <div class="form-group">
            <label class="form-label" for="archive-days-input">Archive Policy Control (days)</label>
            <input id="archive-days-input" type="number" min="30" class="form-input" value="${rp.archiveAfterDays}" />
          </div>
          <button type="button" class="btn btn-primary" id="save-retention-btn">Update Retention Policy</button>
        </section>

        <section class="card" aria-label="DeletionRequestWorkflow">
          <div class="card-header-row"><h2 style="margin:0;">Deletion Request Workflow</h2></div>
          <p style="font-size:0.92rem; color:var(--text-muted);">
            Penghapusan permanen harus melalui izin dan audit; tidak tersedia tombol hard-delete langsung tanpa workflow persetujuan.
          </p>
          ${rp.deletionRequests
            .map(
              (req) => `
            <div class="card-veiling" style="padding:14px; margin-bottom:12px;">
              <div><strong>${escapeHtml(req.caseCode)}</strong> · ${renderStatusBadge(req.status === 'Approved' ? 'Completed' : 'Awaiting Review')}</div>
              <div style="font-size:0.9rem; margin:6px 0;">Alasan: ${escapeHtml(req.reason)}</div>
              <div style="font-size:0.86rem; color:var(--text-muted); margin-bottom:8px;">Diminta oleh ${escapeHtml(req.requestedBy)} pada ${escapeHtml(req.requestedAt)}</div>
              ${
                req.status === 'Pending Approval'
                  ? `<button type="button" class="btn btn-danger btn-sm" data-approve-del="${escapeHtml(req.id)}">Approve Deletion Request</button>`
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </section>
      </div>
    `;
  }

  return '';
}

function bindSettingsEvents(root) {
  root.querySelectorAll('[data-settings-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settingsTab = btn.dataset.settingsTab;
      renderSettingsAdminPage(root);
    });
  });

  root.querySelector('#profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.currentUser.displayName = root.querySelector('#profile-display-name').value.trim();
    state.currentUser.department = root.querySelector('#profile-dept').value.trim();
    recordAuditEvent({
      category: 'AdminEvent',
      action: 'Memperbarui profil pengguna',
    });
    addToast('Profil diperbarui.');
    notify();
  });

  root.querySelector('#change-password-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const np = root.querySelector('#new-pw').value;
    const cp = root.querySelector('#conf-pw').value;
    if (np !== cp) {
      alert('Konfirmasi password baru tidak cocok.');
      return;
    }
    recordAuditEvent({
      category: 'AuthEvent',
      action: 'Mengubah password akun',
    });
    addToast('Password berhasil diperbarui.');
    e.target.reset();
  });

  root.querySelectorAll('[data-revoke-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sessions = state.sessions.filter((s) => s.id !== btn.dataset.revokeSession);
      recordAuditEvent({ category: 'AuthEvent', action: 'Mencabut sesi aktif lain' });
      addToast('Sesi dicabut.');
      notify();
    });
  });

  root.querySelector('#logout-all-sessions-btn')?.addEventListener('click', () => {
    showConfirmationDialog({
      title: 'Logout All Sessions',
      message: 'Keluar dari seluruh sesi termasuk sesi ini?',
      confirmLabel: 'Logout All',
      onConfirm: () => logout('Logout semua sesi.'),
    });
  });

  // User Management
  root.querySelector('#invite-user-btn')?.addEventListener('click', () => {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-dialog">
          <h3>Invite User</h3>
          <div class="form-group">
            <label class="form-label" for="inv-name">Display Name *</label>
            <input id="inv-name" type="text" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-email">Email *</label>
            <input id="inv-email" type="email" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-dept">Organization / Department</label>
            <input id="inv-dept" type="text" class="form-input" value="Neuroradiology Unit" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-role">Role</label>
            <select id="inv-role" class="form-select">
              <option value="Radiologist/Doctor">Radiologist/Doctor</option>
              <option value="Administrator">Administrator</option>
              <option value="Auditor">Auditor</option>
            </select>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline" id="inv-cancel">Batal</button>
            <button type="button" class="btn btn-primary" id="inv-submit">Undang Pengguna</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#inv-cancel').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
    modalRoot.querySelector('#inv-submit').addEventListener('click', () => {
      const displayName = modalRoot.querySelector('#inv-name').value.trim();
      const email = modalRoot.querySelector('#inv-email').value.trim();
      const department = modalRoot.querySelector('#inv-dept').value.trim();
      const role = modalRoot.querySelector('#inv-role').value;
      if (!displayName || !email) {
        alert('Nama dan email wajib diisi.');
        return;
      }
      state.users.push({
        id: `usr-${Date.now()}`,
        email,
        displayName,
        role,
        department,
        active: true,
        lastLogin: '-',
      });
      recordAuditEvent({
        category: 'AdminEvent',
        action: `Mengundang pengguna baru: ${email} (${role})`,
      });
      modalRoot.innerHTML = '';
      addToast(`Pengguna ${email} diundang.`);
      notify();
    });
  });

  root.querySelectorAll('[data-user-role]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const targetUser = state.users.find((u) => u.id === sel.dataset.userRole);
      const newRole = e.target.value;
      showConfirmationDialog({
        title: 'Ubah Role Pengguna',
        message: `Ubah role ${targetUser.email} menjadi ${newRole}?`,
        requireReauth: true,
        confirmLabel: 'Simpan Role',
        onConfirm: () => {
          targetUser.role = newRole;
          recordAuditEvent({
            category: 'AdminEvent',
            action: `Mengubah role ${targetUser.email} menjadi ${newRole}`,
          });
          addToast('Role pengguna diperbarui.');
          notify();
        },
      });
    });
  });

  root.querySelectorAll('[data-toggle-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUser = state.users.find((u) => u.id === btn.dataset.toggleUser);
      targetUser.active = !targetUser.active;
      recordAuditEvent({
        category: 'AdminEvent',
        action: `${targetUser.active ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${targetUser.email}`,
      });
      addToast(`Akun ${targetUser.email} ${targetUser.active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      notify();
    });
  });

  root.querySelectorAll('[data-reset-access]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUser = state.users.find((u) => u.id === btn.dataset.resetAccess);
      recordAuditEvent({
        category: 'AdminEvent',
        action: `Melakukan reset akses untuk ${targetUser.email}`,
      });
      addToast(`Tautan reset akses dikirim ke ${targetUser.email}.`);
      notify();
    });
  });

  // Model Management
  root.querySelector('#register-artifact-btn')?.addEventListener('click', () => {
    const fileInput = root.querySelector('#model-artifact-file');
    const fname = fileInput?.files?.[0]?.name || 'dgr_mri.joblib';
    const newId = `DGR-MRI-v1.${state.modelVersions.length}`;
    state.modelVersions.unshift({
      id: newId,
      classifier: `Uploaded Package (${fname})`,
      trainingDate: '2026-12-11',
      datasetVersion: 'UCSF-PDGM-494 (G2–3: 98, G4: 396; 240x240x155)',
      preprocessingVersion: 'zscore-gt0-bin32-v1.0 / PyRadiomics-Original',
      featureSchemaVersion: 'radiomics-3d-296-t1-t1c-t2-lblfrac-v1',
      thresholdVersion: 'pending-youden-recal-validation',
      effectiveDate: '-',
      status: 'Testing',
      changeLog: `Uploaded package (${fname}); awaiting DeploymentValidationChecklist.`,
      checklist: {
        artifact_integrity: true,
        feature_schema: false,
        preprocessing_equivalence: false,
        threshold_calibration: false,
        smoke_test: false,
        validation_evidence: false,
        rollback_version: true,
      },
    });
    recordAuditEvent({
      category: 'AdminEvent',
      action: `Mendaftarkan paket model baru ${newId} (Testing)`,
    });
    addToast(`Versi ${newId} ditambahkan sebagai Testing.`);
    notify();
  });

  root.querySelectorAll('[data-inspect-checklist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = state.modelVersions.find((x) => x.id === btn.dataset.inspectChecklist);
      const modalRoot = document.getElementById('modal-root');
      modalRoot.innerHTML = `
        <div class="modal-backdrop" role="dialog" aria-modal="true">
          <div class="modal-dialog">
            <h3>Deployment Validation Checklist — ${escapeHtml(m.id)}</h3>
            <p style="font-size:0.92rem; color:var(--text-muted);">Aktivasi model baru memerlukan seluruh 7 item validasi berikut:</p>
            ${DEPLOYMENT_VALIDATION_CHECKLIST.map(
              (item) => `
              <label class="checkbox-row">
                <input type="checkbox" data-chk-item="${item.id}" ${m.checklist[item.id] ? 'checked' : ''} />
                <span>${escapeHtml(item.label)}</span>
              </label>
            `
            ).join('')}
            <div class="btn-row" style="justify-content:flex-end; margin-top:16px;">
              <button type="button" class="btn btn-primary" id="save-chk-modal">Simpan Checklist</button>
            </div>
          </div>
        </div>
      `;
      modalRoot.querySelectorAll('[data-chk-item]').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          m.checklist[chk.dataset.chkItem] = e.target.checked;
        });
      });
      modalRoot.querySelector('#save-chk-modal').addEventListener('click', () => {
        modalRoot.innerHTML = '';
        notify();
      });
    });
  });

  root.querySelectorAll('[data-activate-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = state.modelVersions.find((x) => x.id === btn.dataset.activateModel);
      const allPassed = DEPLOYMENT_VALIDATION_CHECKLIST.every((item) => m.checklist[item.id]);
      if (!allPassed) {
        alert('Semua item DeploymentValidationChecklist harus terpenuhi sebelum aktivasi model.');
        return;
      }
      showConfirmationDialog({
        title: 'Activate Model Version',
        message: `Aktifkan ${m.id} sebagai model produksi aktif?`,
        requireReauth: true,
        confirmLabel: 'Activate',
        onConfirm: () => {
          state.modelVersions.forEach((v) => {
            if (v.status === 'Active') v.status = 'Retired';
          });
          m.status = 'Active';
          m.effectiveDate = state.lastUpdated.slice(0, 10);
          recordAuditEvent({
            category: 'AdminEvent',
            action: `Mengaktifkan versi model ${m.id}`,
          });
          addToast(`Model ${m.id} diaktifkan.`);
          notify();
        },
      });
    });
  });

  root.querySelectorAll('[data-retire-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = state.modelVersions.find((x) => x.id === btn.dataset.retireModel);
      m.status = 'Retired';
      recordAuditEvent({ category: 'AdminEvent', action: `Menonaktifkan (Retire) model ${m.id}` });
      addToast(`Model ${m.id} diubah menjadi Retired.`);
      notify();
    });
  });

  // Audit Log
  root.querySelector('#audit-search-input')?.addEventListener('input', (e) => {
    auditSearch = e.target.value;
    renderSettingsAdminPage(root);
    const el = root.querySelector('#audit-search-input');
    el.focus();
    el.setSelectionRange(auditSearch.length, auditSearch.length);
  });

  root.querySelector('#audit-cat-filter')?.addEventListener('change', (e) => {
    auditCategoryFilter = e.target.value;
    renderSettingsAdminPage(root);
  });

  root.querySelector('#export-audit-btn')?.addEventListener('click', () => {
    const csv = [
      ['Timestamp', 'Category', 'User', 'Role', 'CaseCode', 'Action'].join(','),
      ...state.auditLog.map((ev) =>
        [ev.timestamp, ev.category, ev.user, ev.role, ev.caseCode, ev.action]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'DGR_MRI_Audit_Log.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    recordAuditEvent({ category: 'AdminEvent', action: 'Ekspor Audit Log ke CSV' });
    addToast('Audit log diekspor.');
  });

  // Data Retention
  root.querySelector('#save-retention-btn')?.addEventListener('click', () => {
    const days = Number(root.querySelector('#archive-days-input').value);
    showConfirmationDialog({
      title: 'Update Retention Policy',
      message: `Ubah kebijakan auto-archive menjadi ${days} hari?`,
      requireReauth: true,
      confirmLabel: 'Simpan Kebijakan',
      onConfirm: () => {
        state.retentionPolicy.archiveAfterDays = days;
        recordAuditEvent({
          category: 'AdminEvent',
          action: `Mengubah kebijakan auto-archive menjadi ${days} hari`,
        });
        addToast('Kebijakan retensi diperbarui.');
        notify();
      },
    });
  });

  root.querySelectorAll('[data-approve-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const req = state.retentionPolicy.deletionRequests.find((r) => r.id === btn.dataset.approveDel);
      showConfirmationDialog({
        title: 'Approve Deletion Request',
        message: `Setujui penghapusan permanen untuk ${req.caseCode}? Aksi ini dicatat pada audit log.`,
        requireReauth: true,
        confirmLabel: 'Approve',
        onConfirm: () => {
          req.status = 'Approved';
          recordAuditEvent({
            category: 'AdminEvent',
            caseCode: req.caseCode,
            action: `Menyetujui permintaan penghapusan permanen (${req.id})`,
          });
          addToast(`Permintaan penghapusan ${req.caseCode} disetujui.`);
          notify();
        },
      });
    });
  });
}

  Object.defineProperty(exports, 'renderSettingsAdminPage', { enumerable: true, get: () => renderSettingsAdminPage });

  };
  __req('./app.js');
})();