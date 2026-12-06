"""Langkah 5: QC mask. Hitung ukuran mask, tandai yang kosong/terlalu kecil, simpan overlay untuk inspeksi visual.

Output: data/qc_stats.csv, data/qc_excluded.csv, data/qc/overlay_*.png
WAJIB periksa gambar overlay secara visual. Tambahkan volume_id yang salah ke data/qc_excluded.csv bila perlu.
"""
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

import config as C
from utils import binarize_mask

pat = pd.read_csv(C.DATA / "patients.csv", dtype={"volume_id": str})
rows = []
for vid in pat.volume_id:
    f = C.VOL / f"{vid}.npz"
    if not f.exists():
        rows.append(dict(volume_id=vid, n_vox=-1)); continue
    z = np.load(f)
    m = binarize_mask(z["tumor_mask"])
    brain = z["t1c"] > 0
    rows.append(dict(volume_id=vid, n_vox=int(m.sum()), n_slices_tumor=int(m.any(axis=(1, 2)).sum()),
                     frac_in_brain=float((m & brain).sum() / max(m.sum(), 1))))
st = pd.DataFrame(rows).merge(pat[["volume_id", "grade", "y"]], on="volume_id")
st.to_csv(C.DATA / "qc_stats.csv", index=False)

bad = st[(st.n_vox < C.MIN_TUMOR_VOXELS) | (st.frac_in_brain < 0.9)].copy()
bad["reason"] = np.where(bad.n_vox < C.MIN_TUMOR_VOXELS, "mask kosong/terlalu kecil/volume hilang", "mask banyak di luar otak")
bad[["volume_id", "reason"]].to_csv(C.DATA / "qc_excluded.csv", index=False)
print(st.groupby("grade").n_vox.describe())
print(f"\nDikeluarkan otomatis: {len(bad)} pasien -> data/qc_excluded.csv")

# overlay acak per kelas
rng = np.random.default_rng(C.SEED)
ok = st[~st.volume_id.isin(bad.volume_id)]
for y in (0, 1):
    pick = ok[ok.y == y].sample(min(C.N_QC_PER_CLASS, (ok.y == y).sum()), random_state=C.SEED)
    fig, axes = plt.subplots(len(pick), 2, figsize=(7, 3.2 * len(pick)))
    axes = np.atleast_2d(axes)
    for ax, vid, g in zip(axes, pick.volume_id, pick.grade):
        z = np.load(C.VOL / f"{vid}.npz")
        m = binarize_mask(z["tumor_mask"])
        s = int(np.argmax(m.sum(axis=(1, 2))))
        for a, k in zip(ax, ["t1c", "t2"]):
            a.imshow(z[k][s], cmap="gray"); a.contour(m[s], colors="r", linewidths=0.8)
            a.set_title(f"{vid} G{g} {k} s{s}", fontsize=7); a.axis("off")
    plt.tight_layout(); plt.savefig(C.QC / f"overlay_{'higher' if y else 'lower'}.png", dpi=90); plt.close()
print("Overlay disimpan di", C.QC, "- periksa secara visual!")
