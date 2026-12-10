import { state, subscribe, resetInactivityTimer } from './state.js';
import { escapeHtml } from './components.js';
import { renderLoginPage } from './pages/login.js';
import { renderDashboardPage } from './pages/dashboard.js';
import { renderNewAnalysisPage } from './pages/newAnalysis.js';
import { renderMRIReviewPage } from './pages/mriReview.js';
import { renderProcessingPage } from './pages/processing.js';
import { renderResultsPage } from './pages/results.js';
import { renderCaseHistoryPage } from './pages/caseHistory.js';
import { renderCaseDetailPage } from './pages/caseDetail.js';
import { renderModelInfoPage } from './pages/modelInfo.js';
import { renderSettingsAdminPage } from './pages/settingsAdmin.js';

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
