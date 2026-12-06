"""Cek apakah intensitas 8-bit diskalakan PER SLICE atau PER VOLUME (memengaruhi kelayakan fitur intensitas 3D).

Untuk beberapa volume, hitung nilai maksimum tiap slice yang berisi otak.
  - Hampir semua slice bernilai max 255  -> kemungkinan penskalaan PER SLICE: intensitas antar-slice tidak sebanding.
  - Hanya sedikit slice yang 255, sisanya lebih rendah -> penskalaan PER VOLUME: aman untuk fitur 3D.
Output: results/intensity_scaling_check.csv
"""
import numpy as np
import pandas as pd
from datasets import load_dataset

import config as C
from utils import gray

N_VOL = 15
ds = load_dataset(C.HF_DATASET, split="train")
meta = ds.select_columns(["volume_id", "slice_id"]).to_pandas()
idx = meta.groupby("volume_id").indices
pat = pd.read_csv(C.DATA / "patients.csv", dtype={"volume_id": str})
pick = pat.sample(min(N_VOL, len(pat)), random_state=C.SEED).volume_id

rows = []
for vid in pick:
    ii = np.asarray(idx[vid]); ii = ii[np.argsort(meta.slice_id.values[ii])]
    sub = ds.select(ii.tolist())
    mx = {k: [] for k in C.SEQS}
    for r in sub:
        for k in C.SEQS:
            a = gray(r[k])
            if (a > 0).mean() > 0.05:          # slice yang berisi otak
                mx[k].append(int(a.max()))
    for k in C.SEQS:
        v = np.array(mx[k])
        rows.append(dict(volume_id=vid, seq=k, n_slices=len(v), vol_max=int(v.max()),
                         frac_slices_max255=float((v == 255).mean()), median_slice_max=float(np.median(v)),
                         min_slice_max=int(v.min())))
res = pd.DataFrame(rows)
res.to_csv(C.RES / "intensity_scaling_check.csv", index=False)
print(res.groupby("seq")[["frac_slices_max255", "median_slice_max", "min_slice_max"]].mean().round(2))
f = res.frac_slices_max255.mean()
print(f"\nRata-rata proporsi slice ber-max 255: {f:.2f}")
print("=> KEMUNGKINAN PER SLICE (intensitas antar-slice tidak sebanding): kurangi bobot fitur intensitas/tekstur 3D, utamakan shape + lbl__frac_*."
      if f > 0.8 else
      "=> Tampaknya PER VOLUME (atau tidak diskalakan per slice): fitur 3D tetap bermakna, walau 8-bit.")
