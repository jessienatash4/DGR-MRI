# Radiomics + ML: Glioma Lower Grade (WHO 2–3) vs Grade 4 dari MRI Praoperatif

Citra/mask: Hugging Face `Harithi/UCSF_PDGM` (T1, T1c, T2; 8-bit, 240x240x155). **Label & metadata: CSV resmi TCIA v5** (`data/UCSF-PDGM-metadata_v5.csv`).
Model: Elastic-Net LR (utama), Linear SVM, Random Forest dangkal + baseline (dummy, usia+jenis kelamin, volume, usia+volume).
Validasi: nested, repeated StratifiedGroupKFold tingkat pasien. Studi **eksploratori**, bukan alat diagnosis.
Dokumentasi lengkap: **README_Pipeline_Radiomics_Glioma.docx**.

## Instalasi
```bash
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt          # Python 3.10/3.11 (PyRadiomics sering gagal di 3.12+)
```
Unduh `UCSF-PDGM-metadata_v5.csv` dari halaman TCIA UCSF-PDGM -> `data/UCSF-PDGM-metadata_v5.csv`.

## Urutan menjalankan
```bash
python 01_build_patient_table.py        # kohort: HF + CSV TCIA v5, buang 6 follow-up; periksa unmatched_ids.csv
python 02_check_images.py               # go / no-go (format gambar, nilai mask)
python 02b_check_intensity_scaling.py   # intensitas 8-bit diskalakan per slice atau per volume?
python 03_build_volumes.py              # volume 3D per pasien (dapat dilanjutkan)
python 04_qc_masks.py                   # LIHAT data/qc/overlay_*.png secara visual
python 05_extract_radiomics.py          # PyRadiomics 3D + proporsi label (lbl__frac_*)
python 06_run_models.py --repeats 2 --models enet    # uji cepat
python 06_run_models.py                              # penuh (10 pengulangan)
python 07_evaluate.py
python 08_permutation_test.py --model enet --n-perm 200
python 09_leakage_audit.py --repeats 3     # audit bila AUC > 0,9: duplikat + ablasi kelompok fitur
```
Uji kode tanpa data asli:
```bash
export PDGM_DATA_DIR=demo/data PDGM_RESULTS_DIR=demo/results
python make_synthetic_demo.py && python 06_run_models.py --repeats 2 && python 07_evaluate.py --boot 200
```

## Membaca hasil (ringkas)
- `07_evaluate.py` menulis `summary.csv/md`, `comparison_vs_baseline.csv`, `subset_auc.csv` (AUC pada subset sulit, mis. lower grade vs Grade 4 non-GBM),
  `feature_stability.csv`, `subgroup_posthoc.csv`. Kalibrasi dilaporkan mentah **dan** setelah rekalibrasi lintas-validasi (`*_recal`):
  `class_weight='balanced'` menggeser probabilitas (intersep kalibrasi mentah ~ log(n_Grade4/n_lower)), jadi kalibrasi mentah tidak boleh ditafsirkan apa adanya.
- `08_permutation_test.py`: dengan N permutasi, p terkecil yang bisa dilaporkan adalah 1/(N+1). Jika tidak ada AUC acak >= observed, tulis `p < 1/(N+1)`.
  Rata-rata AUC null harus ~0,5; jika jauh di atas 0,5 ada kebocoran di pipeline.
- `ConvergenceWarning` dari solver saga dihitung (kolom `n_conv_warn` di `params_<model>.csv`) dan tidak lagi dicetak ke terminal. Laporkan persentasenya.
- Jangan menyatakan model terbaik bila CI AUC antar model saling tumpang tindih.

## Aturan penting
- Label HANYA dari CSV TCIA v5. `grade`, `tumor_type`, `idh` bukan fitur (hanya analisis post hoc).
- Jumlah per grade = hasil pencocokan CSV yang Anda unduh (TCIA kini menyebut 55/42/403; artikel 2022: 56/43/402).
- Semua langkah yang dipelajari dari data ada di dalam Pipeline per fold. AUC > 0,9 -> audit kebocoran dulu.
- Radiomics harus mengalahkan baseline usia dan volume agar dianggap bernilai.
- Citra 8-bit: tekstur halus kurang andal; utamakan shape, first-order, dan `lbl__frac_*`.

## Status pengujian
Diuji: 06, 07, 08, 09, models.py, utils.py (data sintetis); 06–08 juga sudah dijalankan pada data asli (494 pasien); 01, 02b, 04, label_fractions (data tiruan).
**Belum dijalankan pada data asli:** 01–03 terhadap Hugging Face; **05** (PyRadiomics gagal diinstal di Python 3.12 saat penyusunan). Kirim pesan error bila ada.


### Contoh Output Data Hasil Run Code
https://drive.google.com/drive/folders/1gDTTsJLn_2zsVFnynNEHurj93cIeagdI?usp=drive_link
