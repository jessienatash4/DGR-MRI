"""Langkah 11-12: evaluasi, CI bootstrap, perbandingan dengan baseline, kalibrasi, analisis post hoc.

Positif = Grade 4 (y=1). Sensitivitas = recall Grade 4; spesifisitas = recall lower grade.
PR-AUC dihitung dengan lower grade sebagai kelas positif (kelas minoritas).
Threshold untuk metrik biner berasal dari data latih tiap fold (Youden pada prediksi inner out-of-fold).
Output: results/summary.csv, results/summary.md, results/*.png, results/feature_stability.csv, results/subgroup_posthoc.csv
"""
import argparse
import warnings
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.stats import spearmanr
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.metrics import (roc_auc_score, average_precision_score, brier_score_loss, f1_score,
                             confusion_matrix, roc_curve)

import config as C
from utils import make_lr, load_table

warnings.filterwarnings("ignore")
ap = argparse.ArgumentParser()
ap.add_argument("--boot", type=int, default=C.N_BOOT)
ap.add_argument("--min-n", type=int, default=20, help="ukuran minimum subgrup untuk dilaporkan")
args = ap.parse_args()

idx = pd.read_csv(C.RES / "index.csv", dtype={"volume_id": str, "patient_id": str})
y = idx["y"].to_numpy(int)
models = [p.stem[4:] for p in sorted(C.RES.glob("oof_*.npy"))]
order = [m for m in ["dummy", "age_sex", "volume", "age_volume", "lbl_only", "enet", "svm", "rf", "enet_plus_clin", "gnb", "knn"] if m in models]
OOF = {m: np.load(C.RES / f"oof_{m}.npy") for m in order}
THR = {m: np.load(C.RES / f"thr_{m}.npy") for m in order}
R = next(iter(OOF.values())).shape[0]
rng = np.random.default_rng(C.SEED)


def cal_slope_intercept(yy, p):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    z = np.log(p / (1 - p)).reshape(-1, 1)
    m = make_lr("l2", 1e6, max_iter=2000).fit(z, yy)
    return float(m.coef_[0][0]), float(m.intercept_[0])


def recalibrate(yy, p, seed):
    """Rekalibrasi logistik 1 variabel (logit p) dengan validasi silang agar tidak optimistis.
    Perlu karena class_weight='balanced' menggeser probabilitas ke prior 50:50 (intersep kalibrasi ~ log(396/98))."""
    q = np.clip(p, 1e-6, 1 - 1e-6)
    z = np.log(q / (1 - q)).reshape(-1, 1)
    return cross_val_predict(make_lr("l2", 1e6, max_iter=2000), z, yy,
                             cv=StratifiedKFold(5, shuffle=True, random_state=seed), method="predict_proba")[:, 1]


# ---------- bootstrap tingkat pasien (resample yang sama untuk semua model) ----------
boots = []
while len(boots) < args.boot:
    b = rng.integers(0, len(y), len(y))
    if 0 < y[b].sum() < len(b):
        boots.append(b)
BA = {}
for m in order:
    P = OOF[m]
    BA[m] = np.array([np.mean([roc_auc_score(y[b], P[r, b]) for r in range(R)]) for b in boots])

rows, cms = [], {}
for m in order:
    P, T = OOF[m], THR[m]
    per = []
    cm_sum = np.zeros((2, 2))
    for r in range(R):
        p, t = P[r], T[r]
        pred = (p >= t).astype(int)
        cm = confusion_matrix(y, pred, labels=[0, 1]); cm_sum += cm
        sens = cm[1, 1] / cm[1].sum(); spec = cm[0, 0] / cm[0].sum()
        sl, ic = cal_slope_intercept(y, p)
        prc = recalibrate(y, p, C.SEED + r)
        slr, icr = cal_slope_intercept(y, prc)
        pred05 = (p >= 0.5).astype(int); c5 = confusion_matrix(y, pred05, labels=[0, 1])
        per.append(dict(
            auc=roc_auc_score(y, p), pr_auc_lower=average_precision_score(1 - y, 1 - p),
            brier=brier_score_loss(y, p), cal_slope=sl, cal_intercept=ic,
            brier_recal=brier_score_loss(y, prc), cal_slope_recal=slr, cal_intercept_recal=icr,
            sens_g4=sens, spec_lower=spec, bal_acc=(sens + spec) / 2,
            macro_f1=f1_score(y, pred, average="macro"),
            bal_acc_thr05=(c5[1, 1] / c5[1].sum() + c5[0, 0] / c5[0].sum()) / 2))
    s = pd.DataFrame(per).mean()
    lo, hi = np.nanpercentile(BA[m], [2.5, 97.5])
    rows.append(dict(model=m, auc=s.auc, auc_ci_lo=lo, auc_ci_hi=hi, auc_sd_repeats=pd.DataFrame(per).auc.std(), **s.drop("auc").to_dict()))
    cms[m] = cm_sum / R
summ = pd.DataFrame(rows)

# ---------- perbandingan berpasangan terhadap baseline ----------
cmp_rows = []
for base in [b for b in ["age_sex", "age_volume", "lbl_only"] if b in order]:
    for m in order:
        if m in ("dummy", base):
            continue
        d = BA[m] - BA[base]
        cmp_rows.append(dict(model=m, baseline=base, delta_auc=float(np.mean(d)),
                             ci_lo=float(np.percentile(d, 2.5)), ci_hi=float(np.percentile(d, 97.5)),
                             frac_boot_le0=float(np.mean(d <= 0))))
cmp = pd.DataFrame(cmp_rows)

summ.round(4).to_csv(C.RES / "summary.csv", index=False)
cmp.round(4).to_csv(C.RES / "comparison_vs_baseline.csv", index=False)


def md_table(d):
    d = d.round(3)
    head = "| " + " | ".join(d.columns) + " |\n|" + "---|" * len(d.columns) + "\n"
    return head + "\n".join("| " + " | ".join(str(v) for v in r) + " |" for r in d.values)


with open(C.RES / "summary.md", "w") as f:
    f.write(f"# Ringkasan hasil (n={len(y)}; lower grade={(y==0).sum()}, Grade 4={(y==1).sum()}; {R} pengulangan nested CV)\n\n")
    f.write("Positif = Grade 4. AUC = rata-rata antar pengulangan; CI 95% = bootstrap tingkat pasien.\n\n")
    f.write(md_table(summ) + "\n\n## Perbandingan dengan baseline (delta AUC, bootstrap berpasangan)\n\n" + md_table(cmp) + "\n\n## Confusion matrix rata-rata (baris=sebenarnya, kolom=prediksi; urutan lower, Grade 4)\n\n")
    for m, cm in cms.items():
        f.write(f"**{m}**: {np.round(cm,1).tolist()}\n\n")
print(summ.round(3).to_string(index=False))
print("\nPerbandingan vs baseline:\n", cmp.round(3).to_string(index=False))
best = summ[summ.model.isin(["enet", "svm", "rf", "enet_plus_clin"])].auc.max() if len(summ) else 0
if best > 0.9:
    print("\n!!! AUC > 0,9 : jalankan 09_leakage_audit.py dan 08_permutation_test.py sebelum melaporkan. !!!")

# ---------- plot ROC & kalibrasi ----------
fig, ax = plt.subplots(1, 2, figsize=(12, 5))
for m in order:
    p = OOF[m].mean(axis=0)
    fpr, tpr, _ = roc_curve(y, p)
    ax[0].plot(fpr, tpr, label=f"{m} (AUC {summ.loc[summ.model==m,'auc'].iloc[0]:.2f})")
ax[0].plot([0, 1], [0, 1], "k--", lw=0.8); ax[0].set_xlabel("1 - spesifisitas"); ax[0].set_ylabel("sensitivitas (Grade 4)")
ax[0].set_title("ROC (prediksi out-of-fold, rata-rata pengulangan)"); ax[0].legend(fontsize=7)
for m in [m for m in ("enet", "svm", "rf") if m in order]:
    p = OOF[m].mean(axis=0)
    q = pd.qcut(p, 10, duplicates="drop")
    g = pd.DataFrame({"p": p, "y": y}).groupby(q, observed=True).mean()
    ax[1].plot(g.p, g.y, "o-", label=m)
ax[1].plot([0, 1], [0, 1], "k--", lw=0.8); ax[1].set_xlabel("probabilitas prediksi"); ax[1].set_ylabel("proporsi Grade 4 teramati")
ax[1].set_title("Kalibrasi (desil)"); ax[1].legend()
plt.tight_layout(); plt.savefig(C.RES / "roc_calibration.png", dpi=130); plt.close()

# ---------- stabilitas fitur (model enet) ----------
df, rad_cols = load_table()
if (C.RES / "selected_enet.csv").exists():
    sel = pd.read_csv(C.RES / "selected_enet.csv")
    n_fold = sel[["repeat", "fold"]].drop_duplicates().shape[0]
    fs = sel.groupby("feature").agg(freq=("coef", "size"), mean_coef=("coef", "mean")).reset_index()
    fs["freq"] = fs["freq"] / n_fold
    fs = fs.sort_values("freq", ascending=False)
    top = fs.head(15).copy()
    aligned = df.set_index("volume_id").loc[idx.volume_id]
    for col in ("age", "tumor_voxels"):
        top[f"spearman_{col}"] = [spearmanr(aligned[f], aligned[col], nan_policy="omit")[0] if f in aligned else np.nan for f in top.feature]
    top.round(3).to_csv(C.RES / "feature_stability.csv", index=False)
    print("\nFitur paling stabil (enet):\n", top.round(2).to_string(index=False))
    plt.figure(figsize=(7, 5)); plt.barh(top.feature[::-1], top.freq[::-1]); plt.xlabel("frekuensi terpilih antar fold")
    plt.tight_layout(); plt.savefig(C.RES / "feature_stability.png", dpi=130); plt.close()

# ---------- analisis post hoc per subgrup (hanya subgrup cukup besar) ----------
def wilson(k, n, z=1.96):
    if n == 0:
        return (np.nan, np.nan)
    ph = k / n
    den = 1 + z**2 / n
    c = (ph + z**2 / (2 * n)) / den
    h = z * np.sqrt(ph * (1 - ph) / n + z**2 / (4 * n**2)) / den
    return (c - h, c + h)


if "enet" in order:
    pred = np.stack([(OOF["enet"][r] >= THR["enet"][r]).astype(int) for r in range(R)])
    idx2 = idx.copy()
    if "idh" in idx2.columns:      # ringkas puluhan varian mutasi menjadi dua kelompok
        idx2["idh_group"] = np.where(idx2.idh.astype(str).str.lower().str.contains("wild"), "wildtype", "mutan")
    sub, skipped = [], []
    for col in [c for c in ("tumor_type", "idh_group") if c in idx2.columns]:
        for val, g in idx2.groupby(col):
            i = g.index.to_numpy()
            if len(i) < args.min_n:
                skipped.append(f"{col}={val} (n={len(i)})")
                continue
            acc = float((pred[:, i] == y[i]).mean())
            lo, hi = wilson(acc * len(i), len(i))
            sub.append(dict(by=col, value=val, n=len(i), grade_mix=dict(g.grade.value_counts().sort_index()),
                            proporsi_benar=round(acc, 3), ci95_lo=round(lo, 3), ci95_hi=round(hi, 3)))
    pd.DataFrame(sub).to_csv(C.RES / "subgroup_posthoc.csv", index=False)
    print(f"\nKetepatan prediksi enet per subgrup (post hoc, BUKAN fitur; hanya n >= {args.min_n}):\n", pd.DataFrame(sub).to_string(index=False))
    if skipped:
        print(f"Subgrup dilewati karena terlalu kecil (n < {args.min_n}): " + "; ".join(skipped))
    print("Catatan: CI Wilson bersifat perkiraan (mengabaikan korelasi antar pengulangan).")

# ---------- AUC pada subset sulit, dengan CI bootstrap dan penanda sampel kecil ----------
if "tumor_type" in idx.columns:
    tt = idx.tumor_type.astype(str)
    gbm = tt.str.contains("Glioblastoma")
    low, g4 = (y == 0), (y == 1)
    subsets = {"lower_vs_GBM": low | (g4 & gbm), "lower_vs_Grade4_bukan_GBM": low | (g4 & ~gbm)}
    if "idh" in idx.columns:
        wt = idx.idh.astype(str).str.lower().str.contains("wild")
        subsets["lowerIDHwt_vs_GBM"] = (low & wt) | (g4 & gbm)
        subsets["lowerIDHmut_vs_Grade4IDHmut"] = (low & ~wt) | (g4 & ~wt)
    rows2 = []
    nb = min(args.boot, 500)
    for name, msk in subsets.items():
        msk = msk.to_numpy()
        ii = np.where(msk)[0]
        n_pos, n_neg = int(y[ii].sum()), int((1 - y[ii]).sum())
        if n_pos < 5 or n_neg < 5:
            continue
        r = dict(subset=name, n=len(ii), n_pos=n_pos, n_neg=n_neg,
                 catatan="CI lebar: kelas kecil < 30" if min(n_pos, n_neg) < 30 else "")
        for m in [m for m in ("age_sex", "age_volume", "enet", "svm", "rf") if m in order]:
            r[m] = float(np.mean([roc_auc_score(y[ii], OOF[m][k][ii]) for k in range(R)]))
            if m in ("enet", "svm", "rf"):
                bs = []
                for _ in range(nb):
                    b = rng.choice(ii, len(ii), replace=True)
                    if 0 < y[b].sum() < len(b):
                        bs.append(np.mean([roc_auc_score(y[b], OOF[m][k][b]) for k in range(R)]))
                r[f"{m}_lo"], r[f"{m}_hi"] = np.percentile(bs, [2.5, 97.5])
        rows2.append(r)
    if rows2:
        sa = pd.DataFrame(rows2); sa.round(3).to_csv(C.RES / "subset_auc.csv", index=False)
        print("\nAUC pada subset sulit (OOF) dengan CI bootstrap 95%:\n", sa.round(3).to_string(index=False))
