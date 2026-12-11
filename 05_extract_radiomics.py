"""Langkah 6-7: normalisasi intensitas + ekstraksi radiomics 3D (whole tumor).

- z-score per sekuens per pasien pada voxel otak (image > 0). Tidak memakai label.
- PyRadiomics, citra Original saja, binCount tetap, tanpa wavelet/LoG.
- Fitur shape diekstraksi sekali (dari sekuens pertama), sekuens lain tanpa shape.
Output: data/radiomics.csv (kolom: volume_id, tumor_voxels, lbl__frac_*, <seq>__original_<kelas>_<fitur>), data/radiomics_failed.csv
"""
import warnings
import numpy as np
import pandas as pd
import SimpleITK as sitk
from joblib import Parallel, delayed
from tqdm import tqdm

import config as C
from utils import binarize_mask, label_fractions


def make_extractor(with_shape):
    from radiomics import featureextractor
    ext = featureextractor.RadiomicsFeatureExtractor(
        binCount=C.BIN_COUNT, label=1, force2D=False, correctMask=True, normalize=False)
    ext.disableAllImageTypes(); ext.enableImageTypeByName("Original")
    ext.disableAllFeatures()
    for cls in C.FEATURE_CLASSES:
        if cls == "shape" and not with_shape:
            continue
        ext.enableFeatureClassByName(cls)
    return ext


def zscore_brain(a):
    a = a.astype("float32")
    brain = a > 0
    mu, sd = a[brain].mean(), a[brain].std()
    return (a - mu) / (sd if sd > 0 else 1.0)


def features_from_arrays(vols, raw_mask, vid="kasus"):
    """Hitung fitur untuk satu pasien dari array: vols = {"t1": ..., "t1c": ..., "t2": ...} (volume 3D),
    raw_mask = mask berlabel. Fungsi yang sama dipakai saat pelatihan dan saat prediksi (12_predict.py)."""
    mask = binarize_mask(raw_mask)
    mk = sitk.GetImageFromArray(mask.astype("uint8")); mk.SetSpacing(C.SPACING)
    row = {"volume_id": vid, "tumor_voxels": int(mask.sum())}
    row.update(label_fractions(raw_mask))        # fitur proporsi label (lbl__frac_*)
    for i, seq in enumerate(C.SEQS):
        im = sitk.GetImageFromArray(zscore_brain(vols[seq])); im.SetSpacing(C.SPACING)
        res = make_extractor(with_shape=(i == 0)).execute(im, mk)
        for k, v in res.items():
            if not k.startswith("diagnostics"):
                row[f"{seq}__{k}"] = float(v)
    return row


def extract_one(vid):
    import logging
    logging.getLogger("radiomics").setLevel(logging.ERROR)
    try:
        z = np.load(C.VOL / f"{vid}.npz")
        return features_from_arrays({s: z[s] for s in C.SEQS}, z["tumor_mask"], vid), None
    except Exception as e:  # catat dan lanjut
        return None, {"volume_id": vid, "error": repr(e)}


if __name__ == "__main__":
    warnings.filterwarnings("ignore")
    pat = pd.read_csv(C.DATA / "patients.csv", dtype={"volume_id": str})
    qc = C.DATA / "qc_excluded.csv"
    ids = pat.volume_id.tolist()
    if qc.exists():
        bad = set(pd.read_csv(qc, dtype={"volume_id": str}).volume_id)
        ids = [i for i in ids if i not in bad]
    print(f"Mengekstrak {len(ids)} pasien (binCount={C.BIN_COUNT}, spacing={C.SPACING})")
    out = Parallel(n_jobs=C.N_JOBS)(delayed(extract_one)(v) for v in tqdm(ids))
    ok = [r for r, e in out if r is not None]
    fail = [e for r, e in out if e is not None]
    pd.DataFrame(ok).to_csv(C.DATA / "radiomics.csv", index=False)
    pd.DataFrame(fail).to_csv(C.DATA / "radiomics_failed.csv", index=False)
    print(f"Berhasil: {len(ok)} | gagal: {len(fail)}  (lihat data/radiomics_failed.csv)")
    print(f"Jumlah kolom fitur: {len(ok[0]) - 2 if ok else 0}")
