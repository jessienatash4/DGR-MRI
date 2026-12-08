# Ringkasan hasil (n=494; lower grade=98, Grade 4=396; 10 pengulangan nested CV)

Positif = Grade 4. AUC = rata-rata antar pengulangan; CI 95% = bootstrap tingkat pasien.

| model | auc | auc_ci_lo | auc_ci_hi | auc_sd_repeats | pr_auc_lower | brier | cal_slope | cal_intercept | brier_recal | cal_slope_recal | cal_intercept_recal | sens_g4 | spec_lower | bal_acc | macro_f1 | bal_acc_thr05 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dummy | 0.493 | 0.475 | 0.51 | 0.0 | 0.196 | 0.159 | 0.661 | 0.474 | 0.159 | 0.661 | 0.474 | 1.0 | 0.0 | 0.5 | 0.445 | 0.5 |
| age_sex | 0.8 | 0.746 | 0.85 | 0.002 | 0.491 | 0.178 | 0.975 | 1.378 | 0.126 | 0.968 | 0.037 | 0.808 | 0.695 | 0.752 | 0.711 | 0.751 |
| volume | 0.689 | 0.626 | 0.748 | 0.002 | 0.405 | 0.219 | 1.001 | 1.391 | 0.145 | 0.95 | 0.065 | 0.634 | 0.697 | 0.665 | 0.59 | 0.664 |
| age_volume | 0.841 | 0.791 | 0.885 | 0.003 | 0.598 | 0.159 | 0.967 | 1.368 | 0.113 | 0.972 | 0.03 | 0.739 | 0.75 | 0.744 | 0.678 | 0.76 |
| enet | 0.965 | 0.946 | 0.98 | 0.005 | 0.865 | 0.068 | 1.392 | 1.242 | 0.054 | 0.975 | 0.017 | 0.906 | 0.93 | 0.918 | 0.873 | 0.918 |
| svm | 0.97 | 0.952 | 0.983 | 0.004 | 0.889 | 0.05 | 1.233 | -0.166 | 0.05 | 0.977 | 0.013 | 0.91 | 0.928 | 0.919 | 0.877 | 0.891 |
| rf | 0.977 | 0.959 | 0.991 | 0.005 | 0.938 | 0.046 | 1.551 | 0.709 | 0.04 | 0.962 | 0.019 | 0.913 | 0.944 | 0.928 | 0.885 | 0.925 |
| enet_plus_clin | 0.964 | 0.945 | 0.98 | 0.006 | 0.877 | 0.067 | 1.308 | 1.242 | 0.054 | 0.974 | 0.018 | 0.905 | 0.933 | 0.919 | 0.873 | 0.921 |

## Perbandingan dengan baseline (delta AUC, bootstrap berpasangan)

| model | baseline | delta_auc | ci_lo | ci_hi | frac_boot_le0 |
|---|---|---|---|---|---|
| volume | age_sex | -0.113 | -0.197 | -0.029 | 0.995 |
| age_volume | age_sex | 0.041 | 0.01 | 0.073 | 0.008 |
| enet | age_sex | 0.165 | 0.117 | 0.218 | 0.0 |
| svm | age_sex | 0.169 | 0.122 | 0.223 | 0.0 |
| rf | age_sex | 0.176 | 0.127 | 0.23 | 0.0 |
| enet_plus_clin | age_sex | 0.164 | 0.117 | 0.216 | 0.0 |
| age_sex | age_volume | -0.041 | -0.073 | -0.01 | 0.992 |
| volume | age_volume | -0.153 | -0.217 | -0.094 | 1.0 |
| enet | age_volume | 0.124 | 0.084 | 0.167 | 0.0 |
| svm | age_volume | 0.128 | 0.088 | 0.172 | 0.0 |
| rf | age_volume | 0.135 | 0.096 | 0.179 | 0.0 |
| enet_plus_clin | age_volume | 0.123 | 0.085 | 0.167 | 0.0 |

## Confusion matrix rata-rata (baris=sebenarnya, kolom=prediksi; urutan lower, Grade 4)

**dummy**: [[0.0, 98.0], [0.0, 396.0]]

**age_sex**: [[68.1, 29.9], [75.9, 320.1]]

**volume**: [[68.3, 29.7], [145.0, 251.0]]

**age_volume**: [[73.5, 24.5], [103.5, 292.5]]

**enet**: [[91.1, 6.9], [37.4, 358.6]]

**svm**: [[90.9, 7.1], [35.7, 360.3]]

**rf**: [[92.5, 5.5], [34.5, 361.5]]

**enet_plus_clin**: [[91.4, 6.6], [37.8, 358.2]]

