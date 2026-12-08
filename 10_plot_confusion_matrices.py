import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

import config as C
from sklearn.metrics import confusion_matrix


# Membaca label aktual pasien
idx = pd.read_csv(
    C.RES / "index.csv"
)

y = idx["y"].to_numpy(int)

# Model yang akan dibuat Confusion Matrix
models = ["enet", "svm", "rf"]

for model in models:

    oof_file = C.RES / f"oof_{model}.npy"
    thr_file = C.RES / f"thr_{model}.npy"

    OOF = np.load(oof_file)
    THR = np.load(thr_file)

    R = OOF.shape[0]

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

    print(f"Berhasil disimpan: {output}")

print("\nSemua Confusion Matrix selesai dibuat.")