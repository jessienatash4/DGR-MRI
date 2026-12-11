"""Visualisasi akhir hasil evaluasi. Jalankan setelah 06 dan 07.

Output di results/figures/:
  1_tabel_perbandingan.png   5_kalibrasi.png
  2_perbandingan_metrik.png  6_confusion_matrix_dgr_mri.png
  3_auc_ci.png               7_confusion_matrix_semua.png
  4_roc.png                  8_feature_importance.png
"""
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import confusion_matrix, roc_auc_score, roc_curve
from sklearn.model_selection import StratifiedKFold, cross_val_predict

import config as C
from utils import make_lr

FINAL = C.FINAL_MODEL
OUT = C.RES / "figures"
OUT.mkdir(parents=True, exist_ok=True)

if not (C.RES / "summary.csv").exists():
    raise SystemExit("Jalankan 07_evaluate.py dahulu.")
y = pd.read_csv(C.RES / "index.csv")["y"].to_numpy(int)
S = pd.read_csv(C.RES / "summary.csv").sort_values("auc", ascending=False).set_index("model")
models = list(S.index)
OOF = {m: np.load(C.RES / f"oof_{m}.npy") for m in models}
THR = {m: np.load(C.RES / f"thr_{m}.npy") for m in models}
R = OOF[FINAL].shape[0]
color = lambda m: "C3" if m == FINAL else "C0"


def save(name):
    plt.savefig(OUT / name, dpi=200, bbox_inches="tight")
    plt.close()


# 1. tabel perbandingan
tab = pd.read_csv(C.RES / "tabel_perbandingan.csv", dtype=str).drop(columns="Selisih AUC DGR-MRI")
fig, ax = plt.subplots(figsize=(14, 0.45 * (len(tab) + 1)))
ax.axis("off")
t = ax.table(cellText=tab.values, colLabels=tab.columns, loc="center", cellLoc="center",
             colWidths=[0.22] + [0.1] * (len(tab.columns) - 1))
t.auto_set_font_size(False); t.set_fontsize(9); t.scale(1, 1.5)
for (i, j), cell in t.get_celld().items():
    if i == 0:
        cell.set_facecolor("#1f3b57"); cell.set_text_props(color="white", weight="bold")
    elif tab.iloc[i - 1, 0] == C.LABELS[FINAL]:
        cell.set_facecolor("#fde2e1"); cell.set_text_props(weight="bold")
ax.set_title("Perbandingan DGR-MRI dengan model lain", pad=12)
save("1_tabel_perbandingan.png")

# 2. metrik per model
metrics = {"auc": "AUC", "accuracy": "Akurasi", "sens_g4": "Sensitivitas Grade 4",
           "spec_lower": "Spesifisitas Grade 2-3", "bal_acc": "Balanced accuracy", "macro_f1": "Macro F1"}
fig, axes = plt.subplots(2, 3, figsize=(15, 9), sharey=True)
for ax, (k, title) in zip(axes.ravel(), metrics.items()):
    ax.barh([C.LABELS[m] for m in models], S[k], color=[color(m) for m in models])
    for i, v in enumerate(S[k]):
        ax.text(v + 0.01, i, f"{v:.3f}", va="center", fontsize=8)
    ax.set_title(title); ax.set_xlim(0, 1.15)
axes[0, 0].invert_yaxis()
plt.tight_layout(); save("2_perbandingan_metrik.png")

# 3. AUC + CI 95%
fig, ax = plt.subplots(figsize=(8, 5))
for k, m in enumerate(models):
    r = S.loc[m]
    ax.errorbar(r.auc, k, xerr=[[max(r.auc - r.auc_ci_lo, 0)], [max(r.auc_ci_hi - r.auc, 0)]],
                fmt="o", color=color(m), capsize=3)
ax.set_yticks(range(len(models)), [C.LABELS[m] for m in models]); ax.invert_yaxis()
ax.axvline(0.5, color="k", ls="--", lw=0.8)
ax.set_xlabel("ROC-AUC (CI 95% bootstrap)"); ax.set_title("AUC semua model")
save("3_auc_ci.png")

# 4. ROC
fig, ax = plt.subplots(figsize=(7, 6))
for m in models:
    fpr, tpr, _ = roc_curve(y, OOF[m].mean(axis=0))
    ax.plot(fpr, tpr, lw=2.8 if m == FINAL else 1.1, label=f"{C.LABELS[m]} ({S.loc[m, 'auc']:.3f})")
ax.plot([0, 1], [0, 1], "k--", lw=0.8)
ax.set_xlabel("1 - spesifisitas"); ax.set_ylabel("Sensitivitas (Grade 4)")
ax.set_title("Kurva ROC (out-of-fold)"); ax.legend(fontsize=8, loc="lower right")
save("4_roc.png")


# 5. kalibrasi DGR-MRI
def recal(p, seed):
    q = np.clip(p, 1e-6, 1 - 1e-6)
    z = np.log(q / (1 - q)).reshape(-1, 1)
    return cross_val_predict(make_lr("l2", 1e6, max_iter=2000), z, y,
                             cv=StratifiedKFold(5, shuffle=True, random_state=seed), method="predict_proba")[:, 1]


fig, ax = plt.subplots(figsize=(6, 5.4))
for p, lab in [(OOF[FINAL].mean(0), "Mentah"),
               (np.mean([recal(OOF[FINAL][r], C.SEED + r) for r in range(R)], axis=0), "Setelah rekalibrasi")]:
    g = pd.DataFrame({"p": p, "y": y}).groupby(pd.qcut(p, 10, duplicates="drop"), observed=True).mean()
    ax.plot(g.p, g.y, "o-", label=lab)
ax.plot([0, 1], [0, 1], "k--", lw=0.8)
ax.set_xlabel("Probabilitas prediksi Grade 4"); ax.set_ylabel("Proporsi Grade 4 teramati")
ax.set_title("Kalibrasi DGR-MRI"); ax.legend()
save("5_kalibrasi.png")


# 6-7. confusion matrix (rata-rata antar pengulangan)
def draw_cm(ax, m, size):
    cm = np.mean([confusion_matrix(y, (OOF[m][r] >= THR[m][r]).astype(int), labels=[0, 1]) for r in range(R)], axis=0)
    pct = cm / cm.sum(axis=1, keepdims=True)
    ax.imshow(pct, cmap="Blues", vmin=0, vmax=1)
    for i in range(2):
        for j in range(2):
            ax.text(j, i, f"{cm[i, j]:.1f}\n({pct[i, j]:.1%})", ha="center", va="center", fontsize=size,
                    color="white" if pct[i, j] > 0.5 else "black")
    ax.set_xticks([0, 1], ["G2-3", "G4"]); ax.set_yticks([0, 1], ["G2-3", "G4"])
    ax.set_xlabel("Prediksi"); ax.set_ylabel("Sebenarnya"); ax.set_title(C.LABELS[m], fontsize=10)


fig, ax = plt.subplots(figsize=(4.8, 4.5))
draw_cm(ax, FINAL, 12)
save("6_confusion_matrix_dgr_mri.png")

ncol = 4
nrow = int(np.ceil(len(models) / ncol))
fig, axes = plt.subplots(nrow, ncol, figsize=(3.6 * ncol, 3.6 * nrow), squeeze=False)
for ax in axes.ravel():
    ax.axis("off")
for ax, m in zip(axes.ravel(), models):
    ax.axis("on"); draw_cm(ax, m, 9)
plt.tight_layout(); save("7_confusion_matrix_semua.png")

# 8. feature importance
fp = C.RES / "feature_importance.csv"
if fp.exists():
    f = pd.read_csv(fp)
    fig, ax = plt.subplots(figsize=(8, 6))
    ax.barh(f.feature, f.importance, color="C3"); ax.invert_yaxis()
    ax.set_xlabel("Rata-rata importance antar fold"); ax.set_title("20 fitur teratas DGR-MRI")
    save("8_feature_importance.png")

print("Selesai. Gambar disimpan di", OUT)
