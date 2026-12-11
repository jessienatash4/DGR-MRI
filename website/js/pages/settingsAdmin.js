import { DEPLOYMENT_VALIDATION_CHECKLIST } from '../data.js';
import {
  state,
  hasRole,
  getActiveModel,
  recordAuditEvent,
  addToast,
  notify,
  logout,
} from '../state.js';
import {
  renderAppShell,
  bindAppShellEvents,
  renderStatusBadge,
  showConfirmationDialog,
  escapeHtml,
} from '../components.js';

let auditSearch = '';
let auditCategoryFilter = 'All';

export function renderSettingsAdminPage(root) {
  const isAdmin = hasRole('Administrator');
  const isAuditor = hasRole('Auditor');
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
