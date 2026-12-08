
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

import config as C
from sklearn.metrics import confusion_matrix


# ==========================================================
# KONFIGURASI MODEL
# ==========================================================

models = ["enet", "rf", "svm"]


# ==========================================================
# 1. VISUALISASI CONFUSION MATRIX
# ==========================================================

print("\n========== CONFUSION MATRIX ==========")

# Membaca label aktual pasien
idx = pd.read_csv(C.RES / "index.csv")
y = idx["y"].to_numpy(int)

for model in models:

    oof_file = C.RES / f"oof_{model}.npy"
    thr_file = C.RES / f"thr_{model}.npy"

    if not oof_file.exists() or not thr_file.exists():
        raise FileNotFoundError(
            f"File OOF atau threshold untuk model {model.upper()} tidak ditemukan."
        )

    OOF = np.load(oof_file)
    THR = np.load(thr_file)

    R = OOF.shape[0]

    if OOF.shape[1] != len(y):
        raise ValueError(
            f"Jumlah prediksi model {model.upper()} tidak sama "
            "dengan jumlah label aktual."
        )

    cm_sum = np.zeros((2, 2))

    # Menghitung confusion matrix setiap pengulangan
    for r in range(R):

        pred = (OOF[r] >= THR[r]).astype(int)

        cm = confusion_matrix(
            y,
            pred,
            labels=[0, 1]
        )

        cm_sum += cm

    # Rata-rata confusion matrix
    cm_avg = cm_sum / R

    # Membuat heatmap
    fig, ax = plt.subplots(figsize=(7, 5))

    im = ax.imshow(cm_avg, cmap="Blues")

    labels = [
        "Lower Grade\n(WHO 2–3)",
        "Higher Grade\n(WHO 4)"
    ]

    ax.set_xticks([0, 1])
    ax.set_xticklabels(labels)

    ax.set_yticks([0, 1])
    ax.set_yticklabels(labels)

    ax.set_xlabel("Prediksi Model")
    ax.set_ylabel("Label Aktual")

    ax.set_title(
        f"Confusion Matrix - {model.upper()}"
    )

    # Menampilkan angka pada setiap sel
    for i in range(2):
        for j in range(2):

            value = cm_avg[i, j]

            color = (
                "white"
                if value > cm_avg.max() / 2
                else "black"
            )

            ax.text(
                j, i,
                f"{value:.1f}",
                ha="center",
                va="center",
                color=color,
                fontsize=13,
                fontweight="bold"
            )

    fig.colorbar(
        im,
        ax=ax,
        label="Rata-rata jumlah pasien"
    )

    plt.tight_layout()

    output = C.RES / f"confusion_matrix_{model}.png"

    plt.savefig(
        output,
        dpi=300,
        bbox_inches="tight"
    )

    plt.close()

    print(f"Confusion Matrix {model.upper()} tersimpan: {output}")


# ==========================================================
# 2. VISUALISASI SENSITIVITY / RECALL DAN SPECIFICITY
# ==========================================================

print("\n========== SENSITIVITY DAN SPECIFICITY ==========")

# Membaca hasil evaluasi dari summary.csv
summary_file = C.RES / "summary.csv"

if not summary_file.exists():
    raise FileNotFoundError(
        f"File tidak ditemukan: {summary_file}"
    )

df = pd.read_csv(summary_file)

# Memastikan kolom yang dibutuhkan tersedia
required_columns = {
    "model",
    "sens_g4",
    "spec_lower"
}

missing = required_columns - set(df.columns)

if missing:
    raise ValueError(
        f"Kolom berikut tidak ditemukan di summary.csv: {missing}"
    )

# Mengambil hanya ENET, RF, dan SVM
df = (
    df.set_index("model")
    .reindex(models)
    .reset_index()
)

if df[["sens_g4", "spec_lower"]].isna().any().any():
    raise ValueError(
        "Nilai Sensitivity atau Specificity untuk "
        "ENET, RF, atau SVM tidak ditemukan."
    )

# Mengubah nilai desimal menjadi persentase
sensitivity = df["sens_g4"] * 100
specificity = df["spec_lower"] * 100

# Label model
model_labels = {
    "enet": "ENET",
    "rf": "Random Forest (RF)",
    "svm": "SVM"
}

labels = [
    model_labels[model]
    for model in df["model"]
]

# Membuat grouped horizontal bar chart
y_pos = np.arange(len(df))
bar_height = 0.34

fig, ax = plt.subplots(figsize=(10, 5))

bars_sens = ax.barh(
    y_pos - bar_height / 2,
    sensitivity,
    height=bar_height,
    label="Sensitivity / Recall (Grade 4)"
)

bars_spec = ax.barh(
    y_pos + bar_height / 2,
    specificity,
    height=bar_height,
    label="Specificity (Lower Grade)"
)

# Menampilkan nilai persentase di ujung batang
ax.bar_label(
    bars_sens,
    fmt="%.2f%%",
    padding=4,
    fontsize=9
)

ax.bar_label(
    bars_spec,
    fmt="%.2f%%",
    padding=4,
    fontsize=9
)

# Pengaturan grafik
ax.set_yticks(y_pos)
ax.set_yticklabels(labels)
ax.invert_yaxis()

ax.set_xlabel("Nilai (%)")
ax.set_ylabel("Model")

ax.set_title(
    "Perbandingan Sensitivity/Recall dan Specificity"
)

ax.set_xlim(0, 108)

# Legenda di sebelah kanan grafik
ax.legend(
    loc="center left",
    bbox_to_anchor=(1.02, 0.5)
)

ax.grid(
    axis="x",
    alpha=0.3
)

ax.set_axisbelow(True)

fig.subplots_adjust(right=0.70)

plt.tight_layout()

# Menyimpan grafik
output = C.RES / "sensitivity_specificity_comparison.png"

plt.savefig(
    output,
    dpi=300,
    bbox_inches="tight"
)

plt.close()

print(
    f"Grafik Sensitivity dan Specificity tersimpan: {output}"
)


# ==========================================================
# 3. SELESAI
# ==========================================================

print("\nSemua visualisasi berhasil dibuat.")
