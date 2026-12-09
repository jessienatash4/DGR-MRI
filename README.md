# DGR-MRI: Diffuse Glioma Radiomics for MRI-Based Grading

Studi **eksploratori** untuk membedakan glioma difus **lower grade (WHO CNS Grade 2–3)** dari **Grade 4** memakai fitur radiomik 3D dari MRI praoperasi (T1, T1c, T2) dan model pembelajaran mesin klasik.
"Grading" di sini berarti klasifikasi biner lower grade vs Grade 4, **bukan** penentuan Grade 2/3/4 penuh. Proyek ini **bukan alat diagnosis** dan tidak menggantikan patologi atau pemeriksaan molekuler.

## Ringkasan hasil

Kohort: 495 pasien unik (Grade 2 = 56, Grade 3 = 43, Grade 4 = 396; label dari CSV klinis TCIA v5), 494 setelah kendali mutu mask (lower grade = 98, Grade 4 = 396).
Dari 396 pasien Grade 4, 368 adalah glioblastoma IDH-wildtype dan 28 astrositoma IDH-mutan.
Validasi: nested cross-validation berulang (5 lipatan x 10 pengulangan) tingkat pasien. Kelas positif = Grade 4.

| Model | AUC (CI 95%) | Sensitivitas Grade 4 | Spesifisitas lower grade | Balanced acc. | PR-AUC lower grade |
|---|---|---|---|---|---|
| Dummy | 0,493 (0,475–0,510) | 1,000 | 0,000 | 0,500 | 0,196 |
| Usia + jenis kelamin | 0,800 (0,746–0,850) | 0,808 | 0,695 | 0,752 | 0,492 |
| Volume tumor | 0,689 (0,626–0,748) | 0,634 | 0,697 | 0,665 | 0,405 |
| Usia + volume | 0,841 (0,792–0,885) | 0,739 | 0,750 | 0,744 | 0,598 |
| **Elastic-Net LR** | **0,965 (0,946–0,980)** | 0,906 | 0,930 | 0,918 | 0,865 |
| Linear SVM | 0,970 (0,952–0,983) | 0,910 | 0,928 | 0,919 | 0,889 |
| Random Forest | 0,977 (0,959–0,991) | 0,913 | 0,944 | 0,928 | 0,938 |

- Ketiga model mengalahkan baseline usia + volume: selisih AUC Elastic-Net +0,124 (CI 0,084–0,167). CI ketiga model saling tumpang tindih, jadi tidak ada model yang dapat dinyatakan terbaik.
- Permutation test (Elastic-Net, 200 permutasi): AUC null rata-rata 0,493 (SD 0,034); p < 0,005 (batas resolusi 200 permutasi).
- Audit duplikat: tidak ada baris fitur identik; pasangan paling mirip tidak berusia dan berjenis kelamin sama, sehingga tidak ada tanda follow-up yang lolos.
- Skala intensitas 8-bit ternyata per volume (hanya 1 persen irisan bernilai maksimum 255), sehingga fitur 3D tetap bermakna.

### Apa yang menggerakkan AUC (ablasi kelompok fitur, Elastic-Net, 3 pengulangan)

| Kelompok fitur | Jumlah fitur | AUC |
|---|---|---|
| Semua fitur | 296 | 0,962 |
| Hanya tekstur | 225 | 0,964 |
| Tanpa proporsi label | 293 | 0,958 |
| Tanpa shape dan tanpa proporsi label | 279 | 0,959 |
| Hanya T1c | 93 | 0,959 |
| **Hanya proporsi label mask (`lbl__frac_*`)** | **3** | **0,951** |
| Hanya first-order | 54 | 0,933 |
| Hanya T2 | 93 | 0,869 |
| Hanya T1 | 93 | 0,810 |
| Hanya shape | 14 | 0,744 |

**Cara menafsirkan.** Sinyalnya kuat dan tidak bergantung pada satu kelompok fitur, tetapi sebagian besar berasal dari T1c dan dari proporsi kompartemen mask (enhancing/nekrosis). Tiga angka `lbl__frac_*` saja sudah menghasilkan AUC 0,951, hanya sekitar 0,01 di bawah model penuh. Karena 93 persen Grade 4 adalah glioblastoma IDH-wildtype, model ini terutama membaca fenotipe glioblastoma (enhancement dan nekrosis), bukan "derajat" secara umum. Baseline `lbl_only` (3 fitur) ditambahkan ke kode agar nilai tambah radiomik dapat diuji langsung; **belum dijalankan pada data asli**.

## Data dan lisensi

- Citra dan mask: Hugging Face [`Harithi/UCSF_PDGM`](https://huggingface.co/datasets/Harithi/UCSF_PDGM) (salinan komunitas dari UCSF-PDGM; irisan 2D 8-bit 240 x 240, 155 irisan per volume; T1, T1c, T2).
- Label dan metadata: `UCSF-PDGM-metadata_v5.csv` dari TCIA. Kolom `who_grade` Hugging Face tidak dipakai (87 volume kosong).
- Dataset asli: Calabrese E, et al. *Radiology: AI* 2022;4(6):e220058, doi:10.1148/ryai.220058. Data: doi:10.7937/tcia.bdgf-8v37. Lisensi **CC BY 4.0**; wajib mencantumkan atribusi.
- Folder `data/` berisi berkas turunan dari data publik tersebut (`patients.csv`, `radiomics.csv`, hasil QC). Volume 3D (`data/vol/*.npz`) tidak disertakan karena besar.

## Struktur

| Berkas | Fungsi |
|---|---|
| `config.py`, `utils.py`, `models.py` | Parameter, fungsi bantu, pipeline dan model |
| `01_build_patient_table.py` | Kohort: Hugging Face + CSV TCIA v5, buang 6 follow-up |
| `02_check_images.py`, `02b_check_intensity_scaling.py` | Cek format gambar, nilai mask, skala intensitas |
| `03_build_volumes.py` | Rekonstruksi volume 3D per pasien |
| `04_qc_masks.py` | Kendali mutu mask dan gambar overlay |
| `05_extract_radiomics.py` | z-score + PyRadiomics 3D + proporsi label |
| `06_run_models.py` | Baseline dan model, nested repeated CV |
| `07_evaluate.py` | Metrik, CI bootstrap, perbandingan baseline, kalibrasi, post hoc |
| `08_permutation_test.py` | Permutation test |
| `09_leakage_audit.py` | Audit duplikat dan ablasi kelompok fitur |
| `10_visualisasi.py` | Confusion matrix dan grafik sensitivitas/spesifisitas |
| `make_synthetic_demo.py` | Data sintetis untuk menguji kode |

## Instalasi

```bash
python3.11 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt    # Python 3.10/3.11; PyRadiomics sering gagal di 3.12+
```

## Urutan menjalankan

```bash
python 01_build_patient_table.py
python 02_check_images.py
python 02b_check_intensity_scaling.py
python 03_build_volumes.py
python 04_qc_masks.py                      # periksa data/qc/overlay_*.png secara visual
python 05_extract_radiomics.py
python 06_run_models.py                    # penuh (10 pengulangan); uji cepat: --repeats 2 --models enet
python 07_evaluate.py
python 08_permutation_test.py --model enet --n-perm 200
python 09_leakage_audit.py --repeats 3
python 10_visualisasi.py                   # butuh results/summary.csv dari langkah 07
```

Menambah baseline `lbl_only` tanpa mengulang model lain:
```bash
python 06_run_models.py --models lbl_only
python 07_evaluate.py
```
Uji tanpa data asli: `export PDGM_DATA_DIR=demo/data PDGM_RESULTS_DIR=demo/results`, lalu `python make_synthetic_demo.py && python 06_run_models.py --repeats 2 && python 07_evaluate.py --boot 200`.

## Keluaran (`results/`)

`summary.csv/md`, `comparison_vs_baseline.csv`, `subset_auc.csv`, `subgroup_posthoc.csv`, `feature_stability.csv/png`, `roc_calibration.png`, `audit_ablation.csv`, `audit_duplicates.txt`, `perm_enet.txt`, `confusion_matrix_*.png`, `sensitivity_specificity_comparison.png`, serta `oof_*.npy`, `thr_*.npy`, `params_*.csv`.
Kalibrasi dilaporkan mentah dan setelah rekalibrasi lintas-validasi (`*_recal`), karena `class_weight='balanced'` menggeser probabilitas.

## Aturan metodologis

1. Satu pasien = satu baris; enam studi follow-up dibuang.
2. Semua langkah yang belajar dari data (imputasi, filter, scaler, seleksi fitur, tuning, threshold) berada di dalam pipeline dan di-fit hanya pada data latih tiap lipatan.
3. `grade`, `tumor_type`, dan `idh` bukan fitur; hanya untuk analisis post hoc.
4. Ambang klasifikasi berasal dari data latih (Youden pada prediksi inner out-of-fold), bukan dari data uji.
5. AUC di atas 0,9 wajib diaudit (`08` dan `09`) sebelum dilaporkan.

## Keterbatasan (wajib ditulis pada laporan)

- Satu pusat, skaner 3 tesla, dewasa dengan glioma difus; tanpa validasi eksternal.
- Citra 8-bit dari salinan komunitas dengan penskalaan yang tidak terdokumentasi; tanpa FLAIR.
- Arti label mask 1/2/4 mengikuti konvensi BraTS dan belum dikonfirmasi per angka.
- Grade 4 sangat terkait dengan glioblastoma IDH-wildtype dan usia; kinerja tidak boleh ditafsirkan sebagai kemampuan menentukan Grade 2 vs 3.
- Mask berasal dari dataset. Penggunaan pada citra baru memerlukan segmentasi otomatis yang menghasilkan label yang sama dan harus divalidasi ulang.
- Jumlah per grade berasal dari CSV v5 yang diunduh (56/43/396); halaman TCIA (55/42/403) dan artikel 2022 (56/43/402) berbeda.

## Status pengujian

Langkah 01–10 sudah dijalankan pada data asli (494 pasien). Baseline `lbl_only` baru ditambahkan dan baru diuji pada data sintetis.

## Contoh keluaran

https://drive.google.com/drive/folders/1gDTTsJLn_2zsVFnynNEHurj93cIeagdI?usp=drive_link
