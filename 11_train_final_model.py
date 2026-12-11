"""Latih model akhir DGR-MRI pada SELURUH pasien dan simpan.

Prasyarat: 05 (data/radiomics.csv) dan 06 (results/oof_<FINAL_MODEL>.npy) sudah dijalankan.
Langkah:
  1. Tuning hiperparameter dengan CV dalam (kriteria AUC) pada seluruh pasien, lalu refit.
  2. Rekalibrasi probabilitas (regresi logistik pada logit) dan ambang keputusan (Youden) ditetapkan dari prediksi
     out-of-fold hasil validasi bersarang (06), bukan dari data yang dipakai melatih model akhir.
  3. Simpan: models/dgr_mri.joblib, models/dgr_mri_meta.json, results/dgr_mri_importance.csv

Kinerja yang DILAPORKAN tetap berasal dari validasi bersarang (06/07), bukan dari model akhir ini.
Catatan: berkas .joblib terikat versi scikit-learn; latih ulang bila versinya berbeda.
"""
import argparse
import datetime
import json
import platform
import sys
import numpy as np
import pandas as pd
import joblib
import sklearn
from sklearn.base import clone
from sklearn.model_selection import GridSearchCV, StratifiedGroupKFold

import config as C
from models import build_dgr_mri, get_features
from utils import load_table, make_lr, selected_with_coefs, youden_threshold

ap = argparse.ArgumentParser()
ap.add_argument("--n-jobs", type=int, default=C.N_JOBS)
args = ap.parse_args()

df, rad_cols = load_table()
y = df["y"].to_numpy(int)
groups = df["patient_id"].astype(str).to_numpy()
spec = build_dgr_mri()
X, cols = get_features(df, rad_cols, spec)

oof_path = C.RES / f"oof_{C.FINAL_MODEL}.npy"
idx_path = C.RES / "index.csv"
if not oof_path.exists() or not idx_path.exists():
    sys.exit("Jalankan 06_run_models.py dahulu (butuh results/oof_*.npy dan index.csv).")
idx = pd.read_csv(idx_path, dtype={"volume_id": str})
if not np.array_equal(idx["volume_id"].to_numpy(), df["volume_id"].to_numpy()):
    sys.exit("Urutan/isi pasien pada results/index.csv berbeda dari data saat ini. Jalankan ulang 06 agar konsisten.")

print(f"Melatih model akhir pada {len(df)} pasien (lower grade = {(y==0).sum()}, Grade 4 = {(y==1).sum()}) ...")
inner = list(StratifiedGroupKFold(C.INNER_FOLDS, shuffle=True, random_state=C.SEED).split(X, y, groups))
gs = GridSearchCV(clone(spec["est"]), spec["grid"], scoring="roc_auc", cv=inner, n_jobs=args.n_jobs, refit=True).fit(X, y)
pipe = gs.best_estimator_
print("Hiperparameter terpilih:", gs.best_params_, f"| AUC CV dalam = {gs.best_score_:.3f}")

# rekalibrasi + ambang dari prediksi out-of-fold validasi bersarang
oof = np.load(oof_path)
R = oof.shape[0]
p_all = np.clip(oof.ravel(), 1e-6, 1 - 1e-6)
y_all = np.tile(y, R)
z = np.log(p_all / (1 - p_all)).reshape(-1, 1)
rc = make_lr("l2", 1e6, max_iter=2000).fit(z, y_all)
slope, intercept = float(rc.coef_[0][0]), float(rc.intercept_[0])
thr_raw = float(youden_threshold(y_all, p_all))
# kinerja memakai ambang per fold dari data latih (tidak optimistis), sama dengan 07
pred = (oof >= np.load(C.RES / f"thr_{C.FINAL_MODEL}.npy")).ravel()
sens = float((pred & (y_all == 1)).sum() / (y_all == 1).sum())
spec_ = float((~pred & (y_all == 0)).sum() / (y_all == 0).sum())
from sklearn.metrics import roc_auc_score
cv_auc = float(np.mean([roc_auc_score(y, oof[r]) for r in range(R)]))
print(f"Rekalibrasi: kemiringan={slope:.3f}, intersep={intercept:.3f} | ambang (probabilitas mentah)={thr_raw:.3f}")
thr_cal = float(1 / (1 + np.exp(-(slope * np.log(thr_raw / (1 - thr_raw)) + intercept))))
print(f"Ambang setara probabilitas terkalibrasi = {thr_cal:.3f} (prevalensi Grade 4 tinggi, jadi ambang bukan 0,5)")
print(f"Kinerja validasi bersarang (ambang per fold): AUC={cv_auc:.3f}, sensitivitas={sens:.3f}, spesifisitas={spec_:.3f}")

feat = df[cols].replace([np.inf, -np.inf], np.nan)
bundle = {
    "pipeline": pipe, "feature_columns": cols, "recal_slope": slope, "recal_intercept": intercept, "threshold_raw": thr_raw,
    "train_mean": feat.mean().to_numpy(float), "train_std": feat.std().replace(0, 1).to_numpy(float),
    "meta": {
        "nama": "DGR-MRI (Diffuse Glioma Radiomics for MRI-Based Grading)", "algoritma": "Extra Trees",
        "tugas": "Lower grade (WHO CNS 2-3) vs Grade 4, glioma difus dewasa, MRI praoperasi",
        "dibuat": datetime.datetime.now().isoformat(timespec="seconds"),
        "n_latih": int(len(df)), "n_lower": int((y == 0).sum()), "n_grade4": int((y == 1).sum()),
        "hiperparameter": {k: (float(v) if isinstance(v, (int, float, np.floating)) else str(v)) for k, v in gs.best_params_.items()},
        "ambang_probabilitas_terkalibrasi": thr_cal, "kinerja_validasi_bersarang": {"auc": cv_auc, "sensitivitas_grade4": sens, "spesifisitas_lower": spec_, "pengulangan": int(R)},
        "praproses_wajib": {"sekuens": C.SEQS, "spacing_mm": list(C.SPACING), "binCount": C.BIN_COUNT, "normalisasi": "z-score pada voksel otak (image > 0) per sekuens",
                            "roi": "whole tumor (mask > 0)", "fitur_tambahan": "lbl__frac_1/2/4 dari mask berlabel (konvensi BraTS, belum dikonfirmasi)"},
        "versi": {"python": platform.python_version(), "scikit-learn": sklearn.__version__, "numpy": np.__version__},
        "peringatan": ["Algoritma dipilih setelah membandingkan beberapa kandidat; AUC bisa sedikit optimistis.", "Bukan alat diagnosis; hanya untuk penelitian.", "Dilatih pada satu pusat (3 tesla), tanpa validasi eksternal.",
                       "Fitur terkuat bergantung pada label mask; mask dari segmentasi lain dapat menggeser hasil."],
    },
}
C.MODEL_DIR.mkdir(parents=True, exist_ok=True)
joblib.dump(bundle, C.MODEL_DIR / "dgr_mri.joblib")
(C.MODEL_DIR / "dgr_mri_meta.json").write_text(json.dumps(bundle["meta"], indent=2, ensure_ascii=False), encoding="utf-8")
names, imp = selected_with_coefs(pipe, cols)
pd.DataFrame({"feature": names, "importance": imp}).sort_values("importance", ascending=False) \
  .to_csv(C.RES / "dgr_mri_importance.csv", index=False)
print(f"Tersimpan: {C.MODEL_DIR / 'dgr_mri.joblib'} | fitur dalam model akhir: {len(names)} (lihat results/dgr_mri_importance.csv)")
