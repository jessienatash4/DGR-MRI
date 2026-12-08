"""Audit untuk AUC tinggi (> 0,9). Menjawab: apa yang menggerakkan AUC, dan adakah tanda kebocoran?

 1. Duplikat / hampir-duplikat vektor fitur antar pasien (mis. follow-up yang lolos).
 2. Ablasi kelompok fitur dengan model Elastic-Net (pipeline, split, dan tuning sama seperti 06):
    semua fitur | tanpa lbl__frac_* | hanya lbl__frac_* | hanya shape | hanya first-order | hanya tekstur |
    satu sekuens saja (T1 / T1c / T2, tanpa shape) | tanpa shape dan tanpa lbl.
Cara membaca:
  - AUC tetap tinggi tanpa lbl__frac_*  -> sinyal tidak hanya dari proporsi label mask.
  - AUC hanya tinggi dengan lbl__frac_* -> model pada dasarnya membaca "ada enhancement/nekrosis" dari segmentasi.
  - Satu kelompok fitur sendirian mendekati AUC penuh -> laporkan; jangan klaim "kombinasi sekuens".
Contoh: python 09_leakage_audit.py --repeats 3
Output: results/audit_ablation.csv, results/audit_duplicates.txt
"""
import os
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import argparse
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from scipy.spatial.distance import cdist
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from tqdm import tqdm

import config as C
from models import build_models, run_fold
from utils import load_table

ap = argparse.ArgumentParser()
ap.add_argument("--repeats", type=int, default=3)
ap.add_argument("--n-jobs", type=int, default=C.N_JOBS)
args = ap.parse_args()

df, rad_cols = load_table()
y = df["y"].to_numpy(int)
groups = df["patient_id"].astype(str).to_numpy()
print(f"n={len(df)} | lower={(y==0).sum()} | Grade 4={(y==1).sum()} | fitur={len(rad_cols)}")

# ---------------- 1. duplikat ----------------
Xall = df[rad_cols].to_numpy(float)
Xall = np.where(np.isnan(Xall), np.nanmedian(Xall, axis=0), Xall)
sd = Xall.std(0); sd[sd == 0] = 1
Z = (Xall - Xall.mean(0)) / sd
D = cdist(Z, Z); np.fill_diagonal(D, np.inf)
nn = D.min(1)
iu = np.dstack(np.unravel_index(np.argsort(D, axis=None)[:20:2], D.shape))[0]
lines = [f"Baris fitur identik persis: {int(pd.DataFrame(Xall).duplicated().sum())}",
         f"Jarak tetangga terdekat: median={np.median(nn):.2f}, minimum={nn.min():.2f}", "",
         "10 pasangan paling mirip (jarak kecil + usia/jenis kelamin sama = curiga follow-up yang lolos):"]
for i, j in iu[:10]:
    a, b = df.loc[i], df.loc[j]
    lines.append(f"  {a.volume_id} vs {b.volume_id} | jarak={D[i, j]:.2f} | usia {a.age:.0f}/{b.age:.0f} | "
                 f"sex {a.sex_male}/{b.sex_male} | grade {a.grade}/{b.grade}")
(C.RES / "audit_duplicates.txt").write_text("\n".join(lines) + "\n")
print("\n".join(lines))

# ---------------- 2. ablasi ----------------
def cols(pred):
    return [c for c in rad_cols if pred(c)]

is_lbl = lambda c: c.startswith("lbl__")
is_shape = lambda c: "_shape_" in c
tex = ("_glcm_", "_glrlm_", "_glszm_", "_gldm_", "_ngtdm_")
subsets = {
    "semua_fitur": rad_cols,
    "tanpa_lbl": cols(lambda c: not is_lbl(c)),
    "hanya_lbl": cols(is_lbl),
    "hanya_shape": cols(is_shape),
    "hanya_firstorder": cols(lambda c: "_firstorder_" in c),
    "hanya_tekstur": cols(lambda c: any(t in c for t in tex)),
    "tanpa_shape_tanpa_lbl": cols(lambda c: not is_shape(c) and not is_lbl(c)),
}
for s in C.SEQS:
    subsets[f"hanya_{s}"] = cols(lambda c, s=s: c.startswith(s + "__") and not is_shape(c))
subsets = {k: v for k, v in subsets.items() if len(v) >= 3}

spec = build_models()["enet"]
spec["track"] = False
splits = []
for r in range(args.repeats):
    cv = StratifiedGroupKFold(C.OUTER_FOLDS, shuffle=True, random_state=C.SEED + r)
    for tr, te in cv.split(np.zeros(len(y)), y, groups):
        splits.append((r, tr, te))

tasks = [(name, r, tr, te) for name in subsets for r, tr, te in splits]
data = {k: df[v].to_numpy(float) for k, v in subsets.items()}
res = Parallel(n_jobs=args.n_jobs)(
    delayed(run_fold)(spec, data[n], y, groups, tr, te, C.SEED + r, subsets[n])
    for n, r, tr, te in tqdm(tasks, desc="ablasi"))

oof = {n: np.full((args.repeats, len(y)), np.nan) for n in subsets}
for (n, r, tr, te), (te_, p, *_rest) in zip(tasks, res):
    oof[n][r, te_] = p
rows = []
for n in subsets:
    a = [roc_auc_score(y, oof[n][r]) for r in range(args.repeats)]
    rows.append(dict(subset=n, n_fitur=len(subsets[n]), auc=np.mean(a), auc_sd=np.std(a)))
out = pd.DataFrame(rows).sort_values("auc", ascending=False)
out.round(4).to_csv(C.RES / "audit_ablation.csv", index=False)
print("\nAblasi kelompok fitur (Elastic-Net, AUC rata-rata antar pengulangan):\n", out.round(3).to_string(index=False))
