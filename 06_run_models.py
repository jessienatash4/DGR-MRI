"""Validasi DGR-MRI dan semua model pembanding dengan nested, repeated StratifiedGroupKFold.
Semua model memakai pembagian data yang sama.

  python 06_run_models.py                          # semua model, 10 pengulangan (bisa beberapa jam di 1 core)
  python 06_run_models.py --repeats 2              # uji cepat
  python 06_run_models.py --models dgr_mri rf      # sebagian model
Output di results/: oof_<model>.npy, thr_<model>.npy, params_<model>.csv, selected_dgr_mri.csv, index.csv
"""
import os
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import argparse
import warnings
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from sklearn.model_selection import StratifiedGroupKFold
from tqdm import tqdm

import config as C
from models import build_models, get_features, run_fold
from utils import load_table

warnings.filterwarnings("ignore")
ap = argparse.ArgumentParser()
ap.add_argument("--repeats", type=int, default=C.N_REPEATS)
ap.add_argument("--models", nargs="*", default=None)
ap.add_argument("--n-jobs", type=int, default=C.N_JOBS)
args = ap.parse_args()

df, rad_cols = load_table()
y = df["y"].to_numpy(int)
groups = df["patient_id"].astype(str).to_numpy()
print(f"Pasien: {len(df)} | lower grade: {(y==0).sum()} | Grade 4: {(y==1).sum()} | fitur radiomics: {len(rad_cols)}")
keep = [c for c in ["volume_id", "patient_id", "y", "grade", "tumor_type", "idh", "age", "sex_male", "tumor_voxels"] if c in df.columns]
df[keep].to_csv(C.RES / "index.csv", index=False)

specs = build_models()
names = args.models or C.ALL_MODELS

# split luar dibuat sekali, sama untuk SEMUA model (perbandingan adil)
splits = []
for r in range(args.repeats):
    cv = StratifiedGroupKFold(C.OUTER_FOLDS, shuffle=True, random_state=C.SEED + r)
    for f, (tr, te) in enumerate(cv.split(np.zeros(len(y)), y, groups)):
        splits.append((r, f, tr, te))

for name in names:
    spec = specs[name]
    X, fnames = get_features(df, rad_cols, spec)
    print(f"\n>>> {name}  (fitur masuk: {X.shape[1]})")
    res = Parallel(n_jobs=args.n_jobs)(
        delayed(run_fold)(spec, X, y, groups, tr, te, C.SEED + r, fnames)
        for r, f, tr, te in tqdm(splits, desc=name))
    oof = np.full((args.repeats, len(y)), np.nan)
    thr = np.full((args.repeats, len(y)), np.nan)
    sel_rows, par_rows = [], []
    for (r, f, tr, te), (te_, p, t, feats, params) in zip(splits, res):
        oof[r, te_] = p
        thr[r, te_] = t
        par_rows.append(dict(repeat=r, fold=f, **params))
        if feats:
            sel_rows += [dict(repeat=r, fold=f, feature=n, coef=c) for n, c in feats]
    np.save(C.RES / f"oof_{name}.npy", oof)
    np.save(C.RES / f"thr_{name}.npy", thr)
    pd.DataFrame(par_rows).to_csv(C.RES / f"params_{name}.csv", index=False)
    if sel_rows:
        pd.DataFrame(sel_rows).to_csv(C.RES / f"selected_{name}.csv", index=False)
    from sklearn.metrics import roc_auc_score
    aucs = [roc_auc_score(y, oof[r]) for r in range(args.repeats)]
    print(f"{name}: AUC rata-rata antar pengulangan = {np.mean(aucs):.3f} (SD {np.std(aucs):.3f})")
print("\nSelesai. Lanjut: python 07_evaluate.py")
