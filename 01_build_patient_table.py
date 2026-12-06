"""Langkah 1-2: bangun kohort. CITRA dari Hugging Face, LABEL dan metadata dari CSV klinis resmi TCIA v5.

Mengapa: kolom who_grade di Hugging Face kosong untuk 87 volume. Label yang dipakai HANYA dari CSV TCIA.

Prasyarat: data/UCSF-PDGM-metadata_v5.csv  (unduh dari halaman koleksi UCSF-PDGM di TCIA)
Output:
  data/patients.csv       kohort akhir (volume_id, patient_id, grade, y, tumor_type, idh, sex_male, age)
  data/unmatched_ids.csv  ID yang tidak cocok antara Hugging Face dan CSV (periksa!)
Opsional: data/exclude_volume_ids.txt (volume_id tambahan yang dibuang, satu per baris)
"""
import argparse
import re
import sys
import numpy as np
import pandas as pd
from datasets import load_dataset

import config as C

ap = argparse.ArgumentParser()
ap.add_argument("--allow-unmatched", action="store_true",
                help="lanjutkan walau ada volume HF yang tidak ditemukan di CSV (volume itu dibuang)")
args = ap.parse_args()


def num_id(s):
    """Ambil nomor pasien dari ID, mis. 'UCSF-PDGM-0433_FU007d' -> 433, 'UCSF-PDGM-004' -> 4."""
    m = re.search(r"(\d+)", str(s).upper().replace("UCSF-PDGM", ""))
    return int(m.group(1)) if m else np.nan


def is_followup_name(s):
    return "_FU" in str(s).upper()


def norm(s):
    return re.sub(r"[^a-z0-9]+", "", str(s).lower())


# ---------------- 1. metadata Hugging Face (struktur slice saja) ----------------
ds = load_dataset(C.HF_DATASET, split="train")
want = ["volume_id", "slice_id", "who_grade", "age"]
meta = ds.select_columns([c for c in want if c in ds.column_names]).to_pandas()
per_vol = meta.groupby("volume_id").size()
print(f"HF: {meta.volume_id.nunique()} volume | slice/volume min-max: {per_vol.min()}-{per_vol.max()}")
if per_vol.min() != C.N_SLICES or per_vol.max() != C.N_SLICES:
    print("PERINGATAN: tidak semua volume punya 155 slice.")
hf = meta.drop_duplicates("volume_id").rename(columns={"age": "hf_age"}).copy()
hf["volume_id"] = hf["volume_id"].astype(str)
hf["num"] = hf["volume_id"].map(num_id)
hf["hf_grade"] = pd.to_numeric(hf.get("who_grade", pd.Series(index=hf.index, dtype=object)).astype(str).str.extract(r"(\d)")[0], errors="coerce")

# ---------------- 2. buang follow-up ----------------
fu = hf.volume_id.map(is_followup_name) | hf.num.isin(C.FOLLOWUP_NUMS)
print(f"\nFollow-up dibuang (catatan TCIA): {int(fu.sum())} -> {hf.loc[fu, 'volume_id'].tolist()}")
if fu.sum() != len(C.FOLLOWUP_NUMS):
    print(f"PERINGATAN: diharapkan {len(C.FOLLOWUP_NUMS)} follow-up. Cek format volume_id Hugging Face vs nomor di config.FOLLOWUP_NUMS.")
hf = hf[~fu]
ex = C.DATA / "exclude_volume_ids.txt"
if ex.exists():
    drop = {l.strip() for l in ex.read_text().splitlines() if l.strip()}
    print(f"Tambahan dibuang dari exclude_volume_ids.txt: {len(drop)}")
    hf = hf[~hf.volume_id.isin(drop)]
if hf.num.duplicated().any():
    sys.exit(f"ERROR: nomor pasien ganda di Hugging Face: {hf.loc[hf.num.duplicated(keep=False), 'volume_id'].tolist()}")

# ---------------- 3. CSV klinis TCIA v5 ----------------
if not C.CLINICAL_CSV.exists():
    sys.exit(f"ERROR: {C.CLINICAL_CSV} tidak ditemukan. Unduh UCSF-PDGM-metadata_v5.csv dari halaman TCIA UCSF-PDGM.")
clin = pd.read_csv(C.CLINICAL_CSV)
print("\nKolom CSV klinis:", list(clin.columns))
cmap = {norm(c): c for c in clin.columns}


def find(key, *must, exact=None):
    if key in C.CLINICAL_COLS:
        return C.CLINICAL_COLS[key]
    if exact and exact in cmap:
        return cmap[exact]
    for k, c in cmap.items():
        if must and all(m in k for m in must):
            return c
    return None


col = dict(id=find("id", exact="id") or clin.columns[0],
           sex=find("sex", exact="sex"), age=find("age", "age"),
           grade=find("grade", "who", "grade"), diagnosis=find("diagnosis", "final", "diagnosis"),
           idh=find("idh", exact="idh"))
print("Pemetaan kolom:", col)
miss_cols = [k for k, v in col.items() if v is None]
if miss_cols:
    sys.exit(f"ERROR: kolom {miss_cols} tidak ditemukan. Isi config.CLINICAL_COLS secara manual.")

cl = pd.DataFrame({
    "csv_id": clin[col["id"]].astype(str),
    "grade": pd.to_numeric(clin[col["grade"]].astype(str).str.extract(r"(\d)")[0], errors="coerce"),
    "tumor_type": clin[col["diagnosis"]].astype(str),
    "idh": clin[col["idh"]].astype(str),
    "sex_male": clin[col["sex"]].astype(str).str.upper().str[0].eq("M").astype(int),
    "age": pd.to_numeric(clin[col["age"]], errors="coerce"),
})
cl["num"] = cl.csv_id.map(num_id)
cl = cl[~cl.csv_id.map(is_followup_name)]
if cl.num.duplicated().any():
    sys.exit(f"ERROR: nomor pasien ganda di CSV: {cl.loc[cl.num.duplicated(keep=False), 'csv_id'].tolist()}")
print(f"CSV: {len(cl)} pasien | grade kosong/unknown: {int(cl.grade.isna().sum())}")

# ---------------- 4. pencocokan ----------------
m = hf.merge(cl, on="num", how="outer", indicator=True)
only_hf, only_csv = m[m._merge == "left_only"], m[m._merge == "right_only"]
pd.concat([only_hf.assign(sumber="hanya_di_HuggingFace")[["volume_id", "num", "sumber"]],
           only_csv.assign(sumber="hanya_di_CSV")[["csv_id", "num", "sumber"]]]).to_csv(C.DATA / "unmatched_ids.csv", index=False)
print(f"\nCocok: {int((m._merge=='both').sum())} | hanya di HF: {len(only_hf)} | hanya di CSV: {len(only_csv)} (-> data/unmatched_ids.csv)")
if len(only_hf) and not args.allow_unmatched:
    sys.exit("Berhenti: ada volume HF tanpa baris CSV. Periksa unmatched_ids.csv; jalankan dengan --allow-unmatched bila sudah dipahami.")
m = m[m._merge == "both"].copy()

# ---- sanity check terhadap kolom Hugging Face ----
both = m.dropna(subset=["hf_grade", "grade"])
print(f"\nCek silang grade HF vs CSV (n={len(both)}): tidak cocok = {int((both.hf_grade != both.grade).sum())}")
if "hf_age" in m.columns:
    d = (pd.to_numeric(m["hf_age"], errors="coerce") - m["age"]).abs()
    print(f"Cek silang usia HF vs CSV: selisih > 1 tahun = {int((d > 1).sum())} dari {int(d.notna().sum())}")

# ---------------- 5. kohort akhir ----------------
m = m.dropna(subset=["grade", "age"])
m = m[m.grade.isin([2, 3, 4])]
m["y"] = (m.grade == 4).astype(int)
m["patient_id"] = "P" + m.num.astype(int).astype(str).str.zfill(4)
out = m[["volume_id", "patient_id", "grade", "y", "tumor_type", "idh", "sex_male", "age"]].reset_index(drop=True)
out["grade"] = out["grade"].astype(int)
out.to_csv(C.DATA / "patients.csv", index=False)

print("\n=== Kohort akhir (label dari CSV TCIA v5) ===")
print(out.grade.value_counts().sort_index())
print(f"Lower grade (0): {(out.y==0).sum()} | Grade 4 (1): {(out.y==1).sum()} | total: {len(out)} | pasien unik: {out.patient_id.nunique()}")
print("\nCrosstab grade x diagnosis:\n", pd.crosstab(out.tumor_type, out.grade))
print("\nCrosstab grade x IDH:\n", pd.crosstab(out.idh, out.grade))
print("\nUsia median per grade:\n", out.groupby("grade").age.median())
print("\nCATATAN: tumor_type/idh/grade BUKAN fitur model (kebocoran label). Hanya untuk analisis post hoc.")
