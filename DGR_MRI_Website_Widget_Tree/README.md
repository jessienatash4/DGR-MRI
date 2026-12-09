# DGR-MRI Website — Widget Tree Specification

Dokumen ini berisi rancangan struktur halaman (widget tree analogy) dan daftar fitur untuk mengembangkan repository [DGR-MRI](https://github.com/jessienatash4/DGR-MRI) menjadi aplikasi web yang dapat digunakan radiolog untuk mengunggah MRI dan segmentation mask, menjalankan pipeline, serta meninjau hasil klasifikasi.

## Isi folder

| File | Halaman | Kegunaan |
|---|---|---|
| `01_Login.txt` | Login / Authentication | Autentikasi dan role pengguna |
| `02_Dashboard.txt` | Dashboard | Ringkasan kasus dan navigasi utama |
| `03_New_Analysis_Upload.txt` | New Analysis & Upload | Data kasus, MRI T1/T1c/T2, dan mask |
| `04_MRI_Mask_Review_QC.txt` | MRI & Mask Review / QC | Preview volume, overlay, dan validasi input |
| `05_Processing.txt` | Processing | Status tahapan preprocessing hingga inference |
| `06_Results.txt` | Results | Output klasifikasi, review radiolog, dan laporan |
| `07_Case_History.txt` | Case History | Pencarian dan daftar kasus |
| `08_Case_Detail.txt` | Case Detail | Detail satu kasus, revisi, catatan, dan audit |
| `09_Model_Information.txt` | Model Information | Metodologi, performa, versi, dan keterbatasan |
| `10_Settings_Administration.txt` | Settings & Administration | Profil, keamanan, user, model, dan audit |

Setiap file `.txt` memuat tujuan halaman, widget tree, fitur, interaksi/navigasi, validasi, serta catatan implementasi.

## 1. Alur utama pengguna

```text
LOGIN
  ↓
DASHBOARD
  ↓
NEW ANALYSIS & UPLOAD
  ├── Informasi/kode kasus
  ├── MRI T1
  ├── MRI T1c
  ├── MRI T2
  └── Tumor segmentation mask
  ↓
MRI & MASK REVIEW / QC
  ├── Periksa volume dan metadata
  ├── Tinjau overlay MRI + mask
  └── Confirm QC / Return for correction
  ↓
PROCESSING
  ├── Import volume dan mapping sekuens
  ├── Validasi geometri/mask
  ├── Normalisasi intensitas
  ├── Ekstraksi radiomics 3D
  ├── Validasi feature schema
  └── Model inference + threshold/calibration
  ↓
RESULTS
  ├── Hasil klasifikasi biner
  ├── Review radiolog
  └── Download report
  ↓
CASE DETAIL / CASE HISTORY
```

## 2. Komponen global yang digunakan berulang

- **AppShell:** kerangka utama halaman setelah login.
- **SidebarNavigation:** Dashboard, New Analysis, Case History, Model Information, Settings; menu administrasi hanya untuk role yang berhak.
- **TopBar:** breadcrumb, notifikasi, profil, dan logout.
- **CaseHeader:** kode kasus, tanggal pemeriksaan, status, dan versi analisis.
- **StatusBadge:** Draft, QC Required, QC Failed, Processing, Completed, Failed, Archived, Awaiting Review, Reviewed.
- **MRIViewer:** viewer untuk T1, T1c, T2 dengan navigasi slice.
- **SegmentationOverlayViewer:** overlay label mask pada MRI; mask berasal dari radiolog, bukan segmentasi otomatis DGR-MRI.
- **ConfirmationDialog:** konfirmasi untuk pembatalan, arsip, perubahan versi, atau tindakan administratif.
- **AuditEvent:** pencatatan tindakan yang penting untuk keamanan dan keterlacakan.

## 3. Batasan teknis yang ditemukan pada repository

Halaman web di atas adalah rancangan produk. Repository DGR-MRI yang ada belum dapat langsung menerima MRI baru dari browser dan mengeluarkan prediksi produksi. Beberapa hal perlu diperhatikan sebelum implementasi.

### 3.1 Target prediksi adalah klasifikasi biner

Model repository membedakan:
- **Lower grade:** WHO CNS Grade 2–3.
- **Grade 4:** WHO CNS Grade 4.

Model tidak memisahkan Grade 2, Grade 3, dan Grade 4 menjadi tiga kelas. UI, report, dan dashboard harus mengikuti definisi biner ini sampai tersedia model multiclass baru yang dilatih dan divalidasi.

### 3.2 Sekuens MRI

Konfigurasi repository menggunakan:
- T1
- T1c
- T2

FLAIR tidak termasuk dalam konfigurasi yang saat ini digunakan. Jangan meminta FLAIR sebagai syarat model yang sekarang.

### 3.3 Mask segmentation

Repository menetapkan `MASK_LABELS = (1, 2, 4)` dan menghitung proporsi masing-masing label sebagai fitur (`lbl__frac_*`). Arti label 1/2/4 disebut belum dikonfirmasi dalam README repository.

Implikasi untuk website:
- Jangan menganggap mask biner 0/1 identik dengan mask berlabel 0/1/2/4.
- Jangan melakukan remapping label otomatis tanpa konfirmasi protokol segmentasi dan validasi ulang pipeline.
- Periksa nilai label, jumlah voxel, dan alignment mask dengan MRI.
- Mask harus berada pada geometri volume MRI yang sesuai.

### 3.4 Format input belum siap untuk upload klinis

Data repository saat ini berasal dari image slices dataset Hugging Face, dengan 155 slice per volume berukuran 240 × 240, kemudian direkonstruksi menjadi volume `.npz`. Repository belum memiliki modul upload dan parsing NIfTI atau DICOM untuk kasus baru.

**Rekomendasi desain antarmuka awal:** gunakan satu volume NIfTI (`.nii` atau `.nii.gz`) untuk masing-masing T1, T1c, T2, dan satu file NIfTI labelmap untuk mask. Ini merupakan target format yang direkomendasikan untuk pengembangan adapter, bukan dukungan yang sudah tersedia dari script repository saat ini.

DICOM upload dapat ditambahkan setelah tersedia modul DICOM ingestion/conversion yang telah diuji, termasuk identifikasi seri T1/T1c/T2 dan penanganan metadata.

### 3.5 Voxel spacing dan geometri

`config.py` menetapkan `SPACING = (1.0, 1.0, 1.0)` sebagai asumsi isotropik yang belum terverifikasi. Untuk aplikasi upload klinis, dimensi, spacing, orientation, origin, dan affine harus dibaca dan diperiksa. Jangan diam-diam mengasumsikan semua MRI memiliki spacing 1 mm atau melakukan resampling tanpa menyesuaikan dan memvalidasi ulang preprocessing/model.

### 3.6 Artefak inference belum tersedia

Script `06_run_models.py` menjalankan repeated nested cross-validation dan menyimpan output evaluasi/fold seperti `oof_*.npy`, `thr_*.npy`, parameter, dan fitur terpilih. Repository belum menyediakan paket final inference yang siap digunakan untuk satu pasien baru.

Sebelum website dapat memberi prediksi, perlu dibuat:
1. Satu model final yang dipilih dan dikunci versinya.
2. Paket preprocessing lengkap yang sama dengan training (imputer, scaler, filter, feature selection, dan classifier).
3. Daftar fitur dan urutan kolom yang persis sesuai dengan artefak model.
4. Threshold keputusan dan calibration object yang sesuai serta tervalidasi.
5. Fungsi/API inference untuk satu kasus baru.
6. Uji kesetaraan output preprocessing terhadap pipeline training.

Jangan menjalankan ulang nested cross-validation setiap kali dokter mengunggah satu pemeriksaan. Website menjalankan inference memakai model final yang sudah dilatih dan diekspor.

### 3.7 Interpretasi hasil dan skor

README menyebut probabilitas mentah dan rekalibrasi karena `class_weight='balanced'` dapat menggeser probabilitas. Karena itu, UI tidak boleh langsung menyebut raw model score sebagai probabilitas diagnosis. Tampilkan probabilitas hanya jika model final, calibration, dan threshold produksi telah ditentukan serta divalidasi. Jika belum, tampilkan output kelas biner beserta penjelasan batasannya.

## 4. Rekomendasi prioritas pengembangan

### MVP — wajib untuk workflow inti
1. Login dan role-based access.
2. Dashboard dan case management.
3. Upload T1, T1c, T2, dan segmentation mask.
4. File/volume adapter dan validasi QC geometri serta label mask.
5. MRI viewer dengan segmentation overlay.
6. Backend preprocessing dan inference model final.
7. Halaman hasil, review radiolog, dan laporan.
8. Riwayat kasus dan audit log dasar.

### Tahap lanjutan
- DICOM ingestion langsung dan pemilihan seri otomatis.
- Administrasi pengguna lebih lengkap.
- Model registry dan version approval workflow.
- Integrasi sistem informasi rumah sakit/PACS bila telah memenuhi persyaratan keamanan dan interoperabilitas.
- Monitoring performa, drift, dan validasi eksternal/prospektif.

## 5. Arsitektur sistem yang disarankan

```text
WEB FRONTEND
  ├── Authentication UI
  ├── Case & Upload UI
  ├── MRI/Mask Viewer
  ├── Processing Status
  └── Results & Report UI
          │
          ▼
BACKEND API
  ├── Authentication & Authorization
  ├── Case Management
  ├── Secure File Upload
  ├── QC/Metadata Validation
  ├── Job Queue
  └── Report & Audit API
          │
          ├──────────────► PRIVATE FILE STORAGE
          │                 ├── MRI T1/T1c/T2
          │                 ├── Segmentation mask
          │                 └── Generated reports
          ▼
PREPROCESSING / INFERENCE WORKER
  ├── NIfTI/DICOM adapter
  ├── Geometry and mask QC
  ├── Intensity normalization
  ├── 3D radiomics extraction
  ├── Feature schema validation
  └── Locked model inference
          │
          ▼
DATABASE / MODEL REGISTRY
  ├── Case metadata and status
  ├── QC records and review notes
  ├── Prediction result and model version
  ├── Audit log
  └── Model/preprocessing artifacts
```

Frontend tidak boleh mengakses artefak model atau file pasien secara langsung. Backend melakukan otorisasi dan meneruskan pekerjaan komputasi ke worker. MRI, mask, dan laporan harus berada di storage privat.

## 6. Prinsip keamanan dan penggunaan klinis

- Gunakan HTTPS dan autentikasi yang aman.
- Terapkan role-based access control pada frontend dan backend.
- Gunakan case code/pseudonym pada tampilan; minimalkan data identitas langsung.
- Enkripsi file dan backup, batasi akses ke object storage, dan catat akses/unduhan.
- Terapkan kebijakan retensi dan penghapusan sesuai kebijakan institusi dan ketentuan yang berlaku.
- Jangan kirim MRI atau metadata pasien ke analytics pihak ketiga.
- Hasil DGR-MRI adalah dukungan keputusan/hasil model, bukan diagnosis definitif dan bukan pengganti histopatologi atau pemeriksaan molekuler.
- Sebelum penggunaan klinis, diperlukan verifikasi teknis menyeluruh, validasi pada data eksternal yang representatif, evaluasi alur kerja, serta persetujuan tata kelola institusi yang relevan.

## 7. Referensi repository yang diperiksa

- Repository: https://github.com/jessienatash4/DGR-MRI
- `README.md`: target klasifikasi, data, hasil validasi, keterbatasan, dan urutan pipeline.
- `config.py`: konfigurasi sekuens T1/T1c/T2, label mask 1/2/4, dan asumsi spacing.
- `utils.py`: binarisasi mask dan perhitungan proporsi label.
- `03_build_volumes.py`: rekonstruksi 155 slice menjadi volume `.npz`.
- `05_extract_radiomics.py`: z-score normalization dan ekstraksi fitur radiomics 3D.
- `models.py` dan `06_run_models.py`: pipeline classifier dan repeated nested cross-validation.

---

**Catatan:** Paket ini adalah spesifikasi struktur halaman dan fitur (product/UI planning), bukan website yang sudah berjalan dan bukan bukti bahwa model telah siap untuk penggunaan klinis.
