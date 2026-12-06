"""Data SINTETIS hanya untuk menguji bahwa kode berjalan end-to-end. BUKAN data pasien. Jangan dilaporkan sebagai hasil.

  PDGM_DATA_DIR=demo/data PDGM_RESULTS_DIR=demo/results python make_synthetic_demo.py
  PDGM_DATA_DIR=demo/data PDGM_RESULTS_DIR=demo/results python 06_run_models.py --repeats 2 --n-jobs 4
  PDGM_DATA_DIR=demo/data PDGM_RESULTS_DIR=demo/results python 07_evaluate.py --boot 200
"""
import numpy as np
import pandas as pd
import config as C

rng = np.random.default_rng(0)
n2, n3, n4 = 55, 42, 398
grade = np.r_[np.full(n2, 2), np.full(n3, 3), np.full(n4, 4)]
n = len(grade)
y = (grade == 4).astype(int)
age = np.where(y == 1, rng.normal(60, 11, n), rng.normal(42, 12, n)).round()
tt = np.where(y == 1, rng.choice(["Glioblastoma, IDH-wildtype", "Astrocytoma, IDH-mutant"], n, p=[.93, .07]),
              rng.choice(["Astrocytoma, IDH-mutant", "Oligodendroglioma"], n))
vid = [f"UCSF-PDGM-{i:04d}" for i in range(n)]
idh = np.where(y == 1, rng.choice(["wildtype","mutant"], n, p=[.92,.08]), rng.choice(["wildtype","mutant"], n, p=[.2,.8]))
pd.DataFrame(dict(volume_id=vid, patient_id=vid, grade=grade, y=y, tumor_type=tt, idh=idh,
                  sex_male=rng.integers(0, 2, n), age=age)).to_csv(C.DATA / "patients.csv", index=False)

# 12 blok fitur berkorelasi; beberapa blok membawa sinyal lemah
n_blocks, per = 12, 25
cols, mats = [], []
for b in range(n_blocks):
    latent = rng.normal(size=n) + (0.5 * (y - y.mean()) if b < 3 else 0) + (0.02 * (age - 50) if b == 3 else 0)
    M = latent[:, None] * rng.uniform(0.5, 1, per) + rng.normal(scale=0.6, size=(n, per))
    mats.append(M); cols += [f"{['t1','t1c','t2'][b % 3]}__original_glcm_b{b}_f{j}" for j in range(per)]
rad = pd.DataFrame(np.hstack(mats), columns=cols)
for k in (1, 2, 4):
    rad[f"lbl__frac_{k}"] = rng.uniform(0, 0.5, n)
rad.insert(0, "tumor_voxels", rng.integers(5000, 80000, n) + (y * 20000))
rad.insert(0, "volume_id", vid)
rad.to_csv(C.DATA / "radiomics.csv", index=False)
print("Data sintetis ditulis ke", C.DATA)
