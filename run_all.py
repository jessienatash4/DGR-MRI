"""Jalankan pelatihan, evaluasi, visualisasi, dan model akhir sekaligus.
Butuh data/patients.csv dan data/radiomics.csv (data/qc_excluded.csv bila ada).

  python run_all.py                # 10 pengulangan
  python run_all.py --repeats 2    # uji cepat
"""
import argparse
import subprocess
import sys

import config as C

ap = argparse.ArgumentParser()
ap.add_argument("--repeats", type=int, default=C.N_REPEATS)
args = ap.parse_args()

for f in ("patients.csv", "radiomics.csv"):
    if not (C.DATA / f).exists():
        sys.exit(f"{C.DATA / f} tidak ditemukan. Salin data kamu ke sana atau jalankan 01-05.")

for cmd in (["06_run_models.py", "--repeats", str(args.repeats)], ["07_evaluate.py"],
            ["10_visualisasi.py"], ["11_train_final_model.py"]):
    print("\n=====", *cmd, "=====", flush=True)
    subprocess.run([sys.executable, str(C.ROOT / cmd[0]), *cmd[1:]], check=True)
