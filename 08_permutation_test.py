"""Permutation test: acak label, jalankan pipeline nested CV penuh, bandingkan AUC.
  python 08_permutation_test.py --model enet --n-perm 200
Hasil: results/perm_<model>.npy dan p-value (p = (1 + #perm >= observed) / (1 + N)).
Observed = rata-rata AUC dari 06_run_models.py; null memakai 1 pengulangan per permutasi (konservatif)."""
import os
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import argparse
import warnings
import numpy as np
from joblib import Parallel, delayed
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from tqdm import tqdm

import config as C
from models import build_models, get_features, run_fold
from utils import load_table

warnings.filterwarnings("ignore")
ap = argparse.ArgumentParser()
ap.add_argument("--model", default="enet")
ap.add_argument("--n-perm", type=int, default=C.N_PERM)
ap.add_argument("--n-jobs", type=int, default=C.N_JOBS)
args = ap.parse_args()

df, rad_cols = load_table()
y = df["y"].to_numpy(int)
groups = df["patient_id"].astype(str).to_numpy()
spec = build_models(secondary=True)[args.model]
X, fnames = get_features(df, rad_cols, spec)


def one_perm(k):
    rng = np.random.default_rng(10_000 + k)
    yp = rng.permutation(y)
    cv = StratifiedGroupKFold(C.OUTER_FOLDS, shuffle=True, random_state=k)
    p = np.full(len(y), np.nan)
    for tr, te in cv.split(X, yp, groups):
        te_, pp, _, _, _ = run_fold(spec, X, yp, groups, tr, te, k, fnames)
        p[te_] = pp
    return roc_auc_score(yp, p)


null = np.array(Parallel(n_jobs=args.n_jobs)(delayed(one_perm)(k) for k in tqdm(range(args.n_perm))))
np.save(C.RES / f"perm_{args.model}.npy", null)
obs = np.mean([roc_auc_score(y, r) for r in np.load(C.RES / f"oof_{args.model}.npy")])
n_ge = int((null >= obs).sum())
p = (1 + n_ge) / (1 + len(null))
p_txt = f"p = {p:.4f}" if n_ge > 0 else f"p < {1 / (1 + len(null)):.4f} (batas resolusi {len(null)} permutasi; tidak ada AUC acak >= observed)"
msg = (f"Model {args.model}: AUC observed = {obs:.3f} | AUC null: rata-rata {null.mean():.3f}, SD {null.std():.3f}, "
       f"rentang {null.min():.3f}-{null.max():.3f} | {p_txt}")
print(msg)
print("Cek kewajaran: rata-rata AUC null harus dekat 0,5. Jika jauh di atas 0,5, ada kebocoran di pipeline.")
(C.RES / f"perm_{args.model}.txt").write_text(msg + "\n")
