import { state, navigate, saveOrSubmitCase, addToast, hasRole } from '../state.js';
import { renderAppShell, bindAppShellEvents, showConfirmationDialog, escapeHtml } from '../components.js';
import { inspectNiftiFile } from '../mriViewer.js';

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

export function initNewAnalysisForRevision(caseObj) {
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

export function resetNewAnalysisForm() {
  uploadState = createFreshUploadState();
}

export function renderNewAnalysisPage(root) {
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
