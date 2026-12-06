"""Langkah 4: rekonstruksi volume 3D per pasien -> data/vol/<volume_id>.npz  (155, 240, 240).
Dapat dilanjutkan (skip file yang sudah ada)."""
import numpy as np
import pandas as pd
from datasets import load_dataset
from tqdm import tqdm

import config as C
from utils import gray

ds = load_dataset(C.HF_DATASET, split="train")
meta = ds.select_columns(["volume_id", "slice_id"]).to_pandas()
idx = meta.groupby("volume_id").indices
pat = pd.read_csv(C.DATA / "patients.csv", dtype={"volume_id": str})

for vid in tqdm(pat.volume_id, desc="volume"):
    f = C.VOL / f"{vid}.npz"
    if f.exists():
        continue
    ii = np.asarray(idx[vid])
    ii = ii[np.argsort(meta.slice_id.values[ii])]
    sl = meta.slice_id.values[ii]
    if len(ii) != C.N_SLICES or not np.array_equal(sl, np.arange(len(sl))):
        print(f"PERINGATAN {vid}: {len(ii)} slice, slice_id tidak berurutan/lengkap")
    rows = ds.select(ii.tolist())
    arrays = {k: [] for k in C.SEQS + ["tumor_mask"]}
    for r in rows:
        for k in arrays:
            arrays[k].append(gray(r[k]))
    np.savez_compressed(f, **{k: np.stack(v) for k, v in arrays.items()})
print("Selesai. Volume tersimpan di", C.VOL)
