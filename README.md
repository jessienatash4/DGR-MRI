# DGR-MRI: Diffuse Glioma Radiomics for MRI-Based Grading

Klasifikasi glioma difus **Grade 2-3 vs Grade 4** dari MRI (T1, T1c, T2) dan mask tumor.
Model akhir: **Extra Trees** pada fitur radiomik 3D + proporsi label mask. Purwarupa penelitian, bukan alat diagnosis.

## Instalasi (Python 3.10/3.11)

    pip install -r requirements.txt

## Menjalankan dengan data yang sudah ada

Taruh `patients.csv`, `radiomics.csv`, `qc_excluded.csv` di folder `data/`, lalu:

    python run_all.py

## Dari awal (citra mentah)

    python 01_build_patient_table.py      # butuh data/UCSF-PDGM-metadata_v5.csv
    python 02_check_images.py
    python 02b_check_intensity_scaling.py
    python 03_build_volumes.py
    python 04_qc_masks.py                 # periksa data/qc/overlay_*.png
    python 05_extract_radiomics.py
    python run_all.py

## Pemeriksaan tambahan (lama; disarankan sebelum melaporkan)

    python 08_permutation_test.py --n-perm 200
    python 09_leakage_audit.py --repeats 3

## Prediksi kasus baru

    python 12_predict.py --features data/radiomics.csv --id <volume_id>
    python 12_predict.py --npz kasus.npz

## Hasil

- `results/tabel_perbandingan.md` dan `.csv`: DGR-MRI vs model lain
- `results/comparison_dgr_vs_lain.csv`: selisih AUC dengan CI 95%
- `results/figures/`: tabel, metrik, AUC, ROC, kalibrasi, confusion matrix, feature importance
- `models/dgr_mri.joblib`: model akhir

## Yang wajib ditulis di laporan

- Extra Trees dipilih setelah membandingkan beberapa kandidat pada kohort yang sama (AUC bisa sedikit optimistis).
- Keunggulan atas Random Forest dan model 3 fitur mask tidak bermakna secara statistik pada pengujian awal.
- Satu pusat, tanpa validasi eksternal; mayoritas Grade 4 adalah glioblastoma.
- Fitur bergantung pada mask tumor.
