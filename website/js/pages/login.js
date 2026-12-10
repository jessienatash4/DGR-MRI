import { APP_META } from '../data.js';
import { authenticate, recordAuditEvent } from '../state.js';
import { escapeHtml } from '../components.js';

let showPassword = false;
let feedbackState = null; // { type: 'invalid'|'disabled'|'server'|'locked', message: string }
let forgotMode = false;
let forgotSentMessage = '';

export function renderLoginPage(root) {
  root.innerHTML = `
    <div class="auth-layout">
      <section class="brand-panel" aria-label="BrandPanel">
        <div>
          <div class="brand-panel-logo">
            <span class="app-logo-mark">DGR</span>
            <h1 class="app-name">${escapeHtml(APP_META.appName)}</h1>
          </div>
          <p class="app-description">${escapeHtml(APP_META.appDescription)}</p>
        </div>

        <div class="brand-disclaimer">
          <div style="font-weight:600; margin-bottom:6px;">${escapeHtml(APP_META.disclaimerText)}</div>
          <div style="font-size:0.9rem; color:var(--veiling-waterfalls);">
            Hasil DGR-MRI adalah dukungan keputusan/hasil model, bukan diagnosis definitif dan bukan pengganti histopatologi atau pemeriksaan molekuler.
          </div>
        </div>
      </section>

      <main class="login-main">
        <div class="login-card">
          <div class="login-header">
            <h2 class="page-title">${forgotMode ? 'Reset Password' : 'Sign in'}</h2>
            <p class="supporting-text">
              ${
                forgotMode
                  ? 'Reset password melalui email yang terdaftar.'
                  : 'Akun dokter/radiolog dibuat atau diundang oleh administrator; tidak tersedia registrasi publik.'
              }
            </p>
          </div>

          ${
            forgotMode
              ? renderForgotPasswordForm()
              : renderLoginForm()
          }

          <div class="security-footer">
            <a href="#" id="privacy-notice-link">Privacy Notice</a>
            <span>${escapeHtml(APP_META.versionLabel)}</span>
          </div>
        </div>
      </main>
    </div>
  `;

  bindLoginEvents(root);
}

function renderLoginForm() {
  return `
    <form id="login-form" novalidate>
      <div class="form-group">
        <label class="form-label" for="login-email">Email</label>
        <input id="login-email" type="email" class="form-input" autocomplete="username" required placeholder="nama@hospital.org" />
      </div>

      <div class="form-group">
        <label class="form-label" for="login-password">Password</label>
        <div class="password-wrapper">
          <input id="login-password" type="${showPassword ? 'text' : 'password'}" class="form-input" autocomplete="current-password" required placeholder="Masukkan password" />
          <button type="button" class="btn btn-outline" id="toggle-password-btn">
            ${showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
        <a href="#" id="forgot-password-link">Forgot password?</a>
        <span style="font-size:0.86rem; color:var(--text-muted);">Role-based access</span>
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

      <button type="submit" class="btn btn-primary" style="width:100%; padding:12px;">Sign in</button>
    </form>

    <div class="card-veiling" style="margin-top:22px; margin-bottom:0; padding:14px 16px;">
      <div style="font-weight:600; font-size:0.9rem; margin-bottom:8px;">Akun uji peran (Role-based access):</div>
      <div class="btn-row">
        <button type="button" class="btn btn-outline btn-sm" data-fill-email="radiologist@hospital.org" data-fill-pass="DgrMri#2026">Radiologist/Doctor</button>
        <button type="button" class="btn btn-outline btn-sm" data-fill-email="admin@hospital.org" data-fill-pass="AdminMri#2026">Administrator</button>
        <button type="button" class="btn btn-outline btn-sm" data-fill-email="auditor@hospital.org" data-fill-pass="AuditMri#2026">Auditor</button>
        <button type="button" class="btn btn-outline btn-sm" data-fill-email="inactive.doc@hospital.org" data-fill-pass="DgrMri#2026">Disabled Account</button>
      </div>
    </div>
  `;
}

function renderForgotPasswordForm() {
  return `
    <form id="forgot-form" novalidate>
      <div class="form-group">
        <label class="form-label" for="forgot-email">Email terdaftar</label>
        <input id="forgot-email" type="email" class="form-input" required placeholder="nama@hospital.org" />
      </div>
      ${
        forgotSentMessage
          ? `<div class="alert alert-success" role="status">${escapeHtml(forgotSentMessage)}</div>`
          : ''
      }
      <div class="btn-row" style="justify-content:space-between;">
        <button type="button" class="btn btn-outline" id="back-to-login-btn">Kembali ke Sign in</button>
        <button type="submit" class="btn btn-primary">Kirim tautan reset</button>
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
      feedbackState = { type: 'invalid', message: 'Email harus memiliki format valid.' };
      renderLoginPage(root);
      return;
    }
    if (!password) {
      feedbackState = { type: 'invalid', message: 'Password wajib diisi.' };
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
      forgotSentMessage = 'Email harus memiliki format valid.';
      renderLoginPage(root);
      return;
    }
    recordAuditEvent({
      category: 'AuthEvent',
      action: 'Permintaan reset password dikirim (tanpa membocorkan status pendaftaran email)',
    });
    forgotSentMessage = 'Jika email terdaftar dalam sistem, instruksi reset password akan dikirimkan.';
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
            <li>Gunakan case code/pseudonim pada tampilan; minimalkan data identitas langsung.</li>
            <li>Session timeout dan logout otomatis diterapkan setelah periode tidak aktif.</li>
            <li>Password atau token tidak disimpan di local storage.</li>
            <li>Jangan kirim MRI atau metadata pasien ke analytics pihak ketiga.</li>
          </ul>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" id="close-privacy-modal">Tutup</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#close-privacy-modal').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  });
}
