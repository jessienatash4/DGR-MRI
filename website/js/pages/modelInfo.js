import { APP_META } from '../data.js';
import { state, navigate, getActiveModel } from '../state.js';
import { renderAppShell, bindAppShellEvents, renderStatusBadge, escapeHtml } from '../components.js';

export function renderModelInfoPage(root) {
  const activeModel = getActiveModel();

  const html = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title" style="margin:0;">About DGR-MRI</h1>
        <span class="badge badge-active-lemon">Active Model: ${escapeHtml(activeModel.id)}</span>
      </div>
      <button type="button" class="btn btn-outline" id="model-back-dashboard-btn">Back to Dashboard</button>
    </div>

    <div class="grid-2">
      <section class="card" aria-label="ModelOverviewCard">
        <div class="card-header-row"><h2 style="margin:0;">Model Overview</h2></div>
        <div class="kv-list">
          <div class="kv-key">Model Name</div>
          <div class="kv-val"><strong>${escapeHtml(APP_META.appName)}</strong> (${escapeHtml(activeModel.id)})</div>

          <div class="kv-key">Model Purpose</div>
          <div class="kv-val">Pipeline radiomics 3D dan machine learning untuk membedakan diffuse glioma lower grade (WHO CNS Grade 2–3) dari Grade 4.</div>

          <div class="kv-key">Intended User</div>
          <div class="kv-val">Radiologist/Doctor sebagai dukungan keputusan (clinical decision-support / research-use status).</div>

          <div class="kv-key">Current Deployment Status</div>
          <div class="kv-val">${renderStatusBadge(activeModel.status)} · Read-only untuk dokter; perubahan versi hanya oleh administrator berwenang.</div>
        </div>
      </section>

      <section class="card" aria-label="PredictionTargetCard">
        <div class="card-header-row"><h2 style="margin:0;">Prediction Target (Klasifikasi Biner)</h2></div>
        <div class="kv-list" style="margin-bottom:14px;">
          <div class="kv-key">Kelas 0 — Lower grade</div>
          <div class="kv-val">WHO CNS Grade 2–3</div>

          <div class="kv-key">Kelas 1 — Grade 4</div>
          <div class="kv-val">WHO CNS Grade 4</div>
        </div>
        <div class="alert alert-warning" style="margin-bottom:0;">
          <strong>Binary Task Warning:</strong> Ini adalah klasifikasi biner. Model yang ada tidak memisahkan Grade 2 dari Grade 3 secara terpisah.
        </div>
      </section>
    </div>

    <div class="grid-2">
      <section class="card" aria-label="RequiredInputCard">
        <div class="card-header-row"><h2 style="margin:0;">Required Input</h2></div>
        <ul style="padding-left:20px; margin-bottom:14px;">
          <li><strong>MRI T1</strong></li>
          <li><strong>MRI T1c</strong> (T1-weighted post-contrast)</li>
          <li><strong>MRI T2</strong></li>
          <li><strong>Tumor segmentation mask</strong> (input dari pengguna/radiolog; bukan segmentasi otomatis DGR-MRI)</li>
        </ul>
        <div class="alert" style="margin-bottom:0;">
          <strong>Unsupported Sequence Notice:</strong> FLAIR tidak termasuk dalam konfigurasi repository saat ini.
        </div>
      </section>

      <section class="card" aria-label="PipelineDiagramPanel">
        <div class="card-header-row"><h2 style="margin:0;">Metodologi Ringkas &amp; Pipeline</h2></div>
        <ol style="padding-left:20px; margin:0;">
          <li style="margin-bottom:6px;"><strong>VolumePreparation:</strong> Rekonstruksi volume 3D.</li>
          <li style="margin-bottom:6px;"><strong>IntensityNormalization:</strong> Z-score normalization per sekuens pada voxel otak dengan intensitas &gt; 0.</li>
          <li style="margin-bottom:6px;"><strong>3DRadiomicsExtraction:</strong> Ekstraksi PyRadiomics 3D pada citra Original (shape, first-order, GLCM, GLRLM, GLSZM, GLDM, NGTDM) + proporsi label mask <code>lbl__frac_*</code>.</li>
          <li style="margin-bottom:6px;"><strong>FeatureSelectionAndScaling:</strong> Imputasi, variance filtering, standardization, correlation filtering, dan feature selection dalam pipeline training.</li>
          <li><strong>ClassifierInference:</strong> Classifier utama pada README: Elastic-Net Logistic Regression, Linear SVM, dan Random Forest.</li>
        </ol>
      </section>
    </div>

    <section class="card" aria-label="ValidationPerformancePanel">
      <div class="card-header-row">
        <h2 style="margin:0;">Validation Performance (Repository README)</h2>
        <span class="badge badge-warning">Internal CV Only · No External Validation</span>
      </div>

      <div class="kv-list" style="margin-bottom:16px;">
        <div class="kv-key">Cohort Description</div>
        <div class="kv-val">Kohort setelah QC: <strong>494 pasien</strong> (Lower grade: <strong>98</strong>; Grade 4: <strong>396</strong>).</div>

        <div class="kv-key">Validation Design</div>
        <div class="kv-val">Repeated nested cross-validation, 5 folds × 10 pengulangan, tingkat pasien.</div>
      </div>

      <div class="table-wrap" style="margin-bottom:16px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Classifier</th>
              <th>Reported AUC</th>
              <th>95% Confidence Interval</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Elastic-Net Logistic Regression</td>
              <td><strong>0.965</strong></td>
              <td>0.946–0.980</td>
            </tr>
            <tr>
              <td>Linear SVM</td>
              <td><strong>0.970</strong></td>
              <td>0.952–0.983</td>
            </tr>
            <tr>
              <td>Random Forest</td>
              <td><strong>0.977</strong></td>
              <td>0.959–0.991</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="alert" style="margin-bottom:12px;">
        <strong>Confidence Interval Notice:</strong> Confidence interval ketiga model saling tumpang tindih; repository tidak menyimpulkan satu model sebagai pemenang yang definitif. Angka ini merupakan hasil validasi internal pada kohort, bukan jaminan performa untuk pasien individual.
      </div>
      <div class="alert alert-warning" style="margin-bottom:0;">
        <strong>No External Validation Notice:</strong> Validasi eksternal dan validasi prospektif belum dilaporkan pada README repository.
      </div>
    </section>

    <section class="card" aria-label="LimitationsPanel">
      <div class="card-header-row"><h2 style="margin:0;">Limitasi yang Wajib Ditampilkan</h2></div>
      <ul style="padding-left:20px; margin:0;">
        <li style="margin-bottom:8px;">Model hanya mengklasifikasikan lower grade (Grade 2–3) versus Grade 4, bukan Grade 2/3/4 secara terpisah.</li>
        <li style="margin-bottom:8px;">Data berasal dari satu pusat dan protokol MRI yang terbatas; validasi eksternal belum dilaporkan.</li>
        <li style="margin-bottom:8px;">Salinan dataset yang digunakan berupa image slices 2D 8-bit berukuran 240 × 240 dengan 155 irisan per volume.</li>
        <li style="margin-bottom:8px;">Pipeline repository menggunakan asumsi voxel spacing 1 mm isotropik yang belum terverifikasi.</li>
        <li style="margin-bottom:8px;">Arti label mask 1/2/4 belum dikonfirmasi secara final pada README repository.</li>
        <li style="margin-bottom:8px;">Kelas Grade 4 didominasi glioblastoma IDH-wildtype, sehingga model dapat terutama menangkap fenotipe tertentu, bukan seluruh keragaman grade secara umum.</li>
        <li style="margin-bottom:8px;">Mask pada input berasal dari pengguna; website tidak boleh mengklaim DGR-MRI melakukan segmentasi otomatis.</li>
        <li>Hasil bukan diagnosis dan tidak menggantikan histopatologi, pemeriksaan molekuler, maupun penilaian klinis.</li>
      </ul>
    </section>

    <section class="card" aria-label="ModelVersionHistory">
      <div class="card-header-row"><h2 style="margin:0;">Model Version History</h2></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Model ID / Version</th>
              <th>Training Date</th>
              <th>Dataset Version</th>
              <th>Preprocessing Version</th>
              <th>Feature Schema</th>
              <th>Threshold / Calibration</th>
              <th>Effective Date</th>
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
                <td>${escapeHtml(m.trainingDate)}</td>
                <td>${escapeHtml(m.datasetVersion)}</td>
                <td>${escapeHtml(m.preprocessingVersion)}</td>
                <td>${escapeHtml(m.featureSchemaVersion)}</td>
                <td>${escapeHtml(m.thresholdVersion)}</td>
                <td>${escapeHtml(m.effectiveDate)}</td>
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
      <h2 style="margin-bottom:10px;">Documentation Links</h2>
      <div class="btn-row">
        <a class="btn btn-primary" href="${escapeHtml(APP_META.repoUrl)}" target="_blank" rel="noopener noreferrer">Repository DGR-MRI (GitHub)</a>
        <button type="button" class="btn btn-outline" id="open-tech-ref-btn">Ringkasan Referensi Repository</button>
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
          <h3>Referensi Repository yang Diperiksa</h3>
          <ul style="padding-left:20px; margin-bottom:18px;">
            <li><code>README.md</code>: target klasifikasi, data, hasil validasi, keterbatasan, dan urutan pipeline.</li>
            <li><code>config.py</code>: konfigurasi sekuens T1/T1c/T2, label mask 1/2/4, dan asumsi spacing.</li>
            <li><code>utils.py</code>: binarisasi mask dan perhitungan proporsi label.</li>
            <li><code>03_build_volumes.py</code>: rekonstruksi 155 slice menjadi volume <code>.npz</code>.</li>
            <li><code>05_extract_radiomics.py</code>: z-score normalization dan ekstraksi fitur radiomics 3D.</li>
            <li><code>models.py</code> dan <code>06_run_models.py</code>: pipeline classifier dan repeated nested cross-validation.</li>
          </ul>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" id="close-ref-modal">Tutup</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#close-ref-modal').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  });
}
