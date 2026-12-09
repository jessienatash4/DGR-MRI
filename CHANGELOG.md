# Perubahan

## Revisi 3
- `07_evaluate.py`: subgrup post hoc hanya dilaporkan bila n >= 20 (`--min-n`), varian mutasi IDH diringkas menjadi `mutan` vs `wildtype`,
  dan setiap proporsi diberi CI Wilson 95%. Subgrup yang dilewati dicetak. AUC pada subset sulit kini diberi CI bootstrap 95%
  dan penanda "CI lebar" bila kelas kecil < 30 (`subset_auc.csv`).

Saran pesan commit: `Laporkan subgrup hanya bila cukup besar dan tambahkan CI pada analisis subgrup dan subset`

## Revisi 2
- Baseline `lbl_only`, README ditulis ulang, `.gitignore` hanya mengecualikan `data/vol/`.

## Revisi 1
- ConvergenceWarning dihitung (`n_conv_warn`), pelaporan p-value permutasi, rekalibrasi, `09_leakage_audit.py`.
