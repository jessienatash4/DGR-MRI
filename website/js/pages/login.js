import { APP_META } from '../data.js';
import { authenticate, recordAuditEvent } from '../state.js';
import { escapeHtml } from '../components.js';

let showPassword = false;
let feedbackState = null; // { type: 'invalid'|'disabled'|'server'|'locked', message: string }
let forgotMode = false;
let forgotSentMessage = '';
let bgFxFrame = null;

export function renderLoginPage(root) {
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
