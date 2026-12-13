import {
  APP_META,
  INITIAL_USERS,
  INITIAL_SESSIONS,
  INITIAL_MODEL_VERSIONS,
  INITIAL_CASES,
  INITIAL_AUDIT_LOG,
  PIPELINE_STEPS,
} from './data.js';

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

export const state = {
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

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  state.lastUpdated = nowTimestamp();
  listeners.forEach((fn) => fn(state));
}

export function addToast(message) {
  const id = Date.now() + Math.random();
  state.toasts.push({ id, message });
  notify();
  setTimeout(() => {
    state.toasts = state.toasts.filter((t) => t.id !== id);
    notify();
  }, 4000);
}

export function recordAuditEvent({ category, caseCode = '-', action }) {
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

export function resetInactivityTimer() {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  if (!state.currentUser) return;
  inactivityTimer = setTimeout(() => {
    logout('Session timeout dan logout otomatis setelah periode tidak aktif.');
  }, SESSION_TIMEOUT_MS);
}

export function navigate(route, params = {}) {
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

export function authenticate(email, password) {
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

export function logout(reasonMessage = '') {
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

export function getActiveModel() {
  return state.modelVersions.find((m) => m.status === 'Active') || state.modelVersions[0];
}

export function getSelectedCase() {
  return (
    state.cases.find(
      (c) => c.caseCode === state.selectedCaseCode && c.revision === state.selectedCaseRevision
    ) ||
    state.cases.find((c) => c.caseCode === state.selectedCaseCode) ||
    state.cases[0]
  );
}

export function getNotifications() {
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

export function getPermittedCases() {
  if (!state.currentUser) return [];
  // Administrator & Auditor can view unit cases; Radiologist views unit cases
  return state.cases;
}

export function canAccessRoute(route) {
  if (!state.currentUser) return route === 'login';
  return true;
}

export function hasRole(...roles) {
  return state.currentUser && roles.includes(state.currentUser.role);
}

export function saveOrSubmitCase({ form, files, mode, existingCaseCode = null, existingRevision = null }) {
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

export function confirmCaseQC(caseObj) {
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

export function rejectCaseQC(caseObj, reason) {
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

export function startPipelineSimulation(caseObj) {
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

export function advanceProcessingNow(caseObj) {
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
