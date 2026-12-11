"""Prediksi DGR-MRI untuk kasus baru.

Dua cara masukan:
  python 12_predict.py --features data/radiomics.csv [--id UCSF-PDGM-0004]   # tabel fitur hasil 05 (kolom sama)
  python 12_predict.py --npz kasus.npz                                       # volume + mask (t1, t1c, t2, tumor_mask) dgn praproses sama
Keluaran: tabel di layar dan results/predictions.csv.

PENTING: model ini purwarupa penelitian, bukan alat diagnosis. Masukan harus melewati praproses yang SAMA
dengan data latih (sekuens T1, T1c, T2 yang sejajar, resolusi 1 mm, tengkorak dibuang, mask berlabel konvensi BraTS).
Mode --npz memanggil ekstraksi PyRadiomics dan belum diuji di lingkungan penyusun.
"""
import argparse
import importlib
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import joblib

import config as C

ap = argparse.ArgumentParser()
ap.add_argument("--model", default=str(C.MODEL_DIR / "dgr_mri.joblib"))
ap.add_argument("--features", help="CSV fitur (kolom volume_id + kolom fitur seperti data/radiomics.csv)")
ap.add_argument("--id", help="hanya prediksi untuk volume_id ini (mode --features)")
ap.add_argument("--npz", help="berkas .npz berisi t1, t1c, t2, tumor_mask (volume 3D)")
ap.add_argument("--out", default=str(C.RES / "predictions.csv"))
args = ap.parse_args()
if not args.features and not args.npz:
    sys.exit("Isi --features atau --npz.")

bundle = joblib.load(args.model)
cols = bundle["feature_columns"]
if args.npz:
    mod = importlib.import_module("05_extract_radiomics")
    z = np.load(args.npz)
    df = pd.DataFrame([mod.features_from_arrays({s: z[s] for s in C.SEQS}, z["tumor_mask"], Path(args.npz).stem)])
else:
    df = pd.read_csv(args.features, dtype={"volume_id": str})
    if args.id:
        df = df[df["volume_id"] == args.id]
        if df.empty:
            sys.exit(f"volume_id {args.id} tidak ditemukan.")
missing = [c for c in cols if c not in df.columns]
if missing:
    sys.exit(f"{len(missing)} kolom fitur hilang, mis.: {missing[:5]}. Praproses/ekstraksi harus sama dengan data latih.")

X = df[cols].replace([np.inf, -np.inf], np.nan).to_numpy(float)
p_raw = bundle["pipeline"].predict_proba(X)[:, 1]
q = np.clip(p_raw, 1e-6, 1 - 1e-6)
p = 1 / (1 + np.exp(-(bundle["recal_slope"] * np.log(q / (1 - q)) + bundle["recal_intercept"])))
qt = float(np.clip(bundle["threshold_raw"], 1e-6, 1 - 1e-6))
thr_cal = 1 / (1 + np.exp(-(bundle["recal_slope"] * np.log(qt / (1 - qt)) + bundle["recal_intercept"])))
zsc = np.abs((X - bundle["train_mean"]) / bundle["train_std"])
n_out = np.nansum(zsc > 6, axis=1)
out = pd.DataFrame({
    "volume_id": df["volume_id"].to_numpy() if "volume_id" in df else np.arange(len(df)),
    "p_grade4_terkalibrasi": p.round(3), "p_mentah": p_raw.round(3),
    "prediksi": np.where(p_raw >= bundle["threshold_raw"], "Grade 4 (tinggi)", "Lower grade (WHO 2-3)"),
    "fitur_di_luar_rentang_latih": n_out.astype(int),
})
out["catatan"] = np.where(out.fitur_di_luar_rentang_latih > 0.05 * len(cols), "PERIKSA: banyak fitur di luar rentang data latih", "")
Path(args.out).parent.mkdir(parents=True, exist_ok=True)
out.to_csv(args.out, index=False)
print(out.to_string(index=False))
print(f"\nAmbang keputusan: probabilitas terkalibrasi >= {thr_cal:.2f} dianggap Grade 4 (indeks Youden; menyeimbangkan sensitivitas dan spesifisitas, BUKAN 0,5).")
print("Peringatan: purwarupa penelitian, BUKAN alat diagnosis. Dilatih pada satu pusat tanpa validasi eksternal.")
