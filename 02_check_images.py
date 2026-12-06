"""Langkah 3: cek kualitas gambar (go / no-go). Jalankan sebelum membangun volume.

Mencetak mode, dtype, rentang nilai, jumlah nilai intensitas unik (<=256 -> kemungkinan 8-bit),
dan nilai unik mask. Menyimpan contoh slice ke data/qc/check_sample.png.
"""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from datasets import load_dataset

import config as C
from utils import gray

ds = load_dataset(C.HF_DATASET, split="train")
print("Fitur dataset:", ds.features)

row = None
for i, r in enumerate(ds):
    if r.get("is_tumorous") and np.asarray(gray(r["tumor_mask"])).max() > 0:
        row = r
        print(f"Slice bertumor pertama ditemukan di baris {i}: volume={r['volume_id']} slice={r['slice_id']}")
        break
    if i > 20000:
        break
if row is None:
    raise SystemExit("Tidak menemukan slice bertumor di 20000 baris pertama.")

fig, ax = plt.subplots(1, 4, figsize=(14, 4))
for a, k in zip(ax, ["t1", "t1c", "t2", "tumor_mask"]):
    img = row[k]
    arr = gray(img)
    n_unique = len(np.unique(arr))
    print(f"{k:11s} mode={getattr(img, 'mode', '?'):6s} dtype={arr.dtype} shape={arr.shape} "
          f"min={arr.min()} max={arr.max()} nilai_unik={n_unique}")
    a.imshow(arr, cmap="gray"); a.set_title(k); a.axis("off")
print("Nilai unik mask:", np.unique(gray(row["tumor_mask"]))[:20])
plt.tight_layout(); plt.savefig(C.QC / "check_sample.png", dpi=120)

print("\nINTERPRETASI:")
print("- nilai_unik <= 256 pada T1/T1c/T2  -> kemungkinan 8-bit: utamakan fitur shape & first-order,")
print("  tekstur halus kurang andal. Tetap pakai binCount tetap (config.BIN_COUNT).")
print("- Mask 0/1 -> whole tumor = mask>0. Mask 0/255 -> otomatis memakai >127.")
print("- Mask multi-label (mis. 0,1,2,4): JANGAN berasumsi artinya; cek dokumentasi TCIA. Analisis utama: mask>0.")
print("- Jika nilai mask berisik (banyak nilai unik) -> kemungkinan JPEG; set config.MASK_THRESHOLD=127.")
