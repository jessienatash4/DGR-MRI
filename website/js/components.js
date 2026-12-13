import { APP_META } from './data.js';
import { state, navigate, logout, hasRole, getNotifications } from './state.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderStatusBadge(status) {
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

export function showConfirmationDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', requireReauth = false, onConfirm }) {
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

export function renderCaseHeader(caseObj) {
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

export function renderAppShell(breadcrumbItems, pageHtml) {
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

export function bindAppShellEvents(root) {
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
