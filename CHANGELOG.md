# Perubahan

## Revisi setelah run pertama pada data asli (494 pasien)
- `models.py`: ConvergenceWarning dari worker joblib ditangkap dan dihitung (`n_conv_warn`, `n_other_warn` di `params_<model>.csv`)
  alih-alih membanjiri terminal (filter di proses utama tidak berlaku di worker). Hasil model tidak berubah.
- `08_permutation_test.py`: p-value dilaporkan benar (`p < 1/(N+1)` bila tidak ada AUC acak >= observed), mencetak statistik null,
  dan menyimpan `results/perm_<model>.txt`.
- `07_evaluate.py`: tambah kalibrasi setelah rekalibrasi lintas-validasi (`brier_recal`, `cal_slope_recal`, `cal_intercept_recal`);
  tambah `subset_auc.csv` (AUC pada subset sulit); pesan AUC > 0,9 menunjuk ke skrip audit.
- `09_leakage_audit.py` (baru): cek duplikat/hampir-duplikat fitur antar pasien dan ablasi kelompok fitur.
- `README.md`, `.gitignore`: diperbarui.

Saran pesan commit: `Revisi: hitung ConvergenceWarning, perbaiki pelaporan p-value permutasi, tambah rekalibrasi dan audit kebocoran`
