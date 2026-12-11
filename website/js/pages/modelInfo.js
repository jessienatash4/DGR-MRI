import { APP_META, EVALUATION_RESULTS } from '../data.js';
import { state, navigate, getActiveModel } from '../state.js';
import { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } from '../components.js';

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

export function renderModelInfoPage(root) {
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
