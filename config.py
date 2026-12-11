"""Konfigurasi terpusat. Ubah nilai di sini, bukan di dalam skrip."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("PDGM_DATA_DIR", ROOT / "data"))
RES = Path(os.environ.get("PDGM_RESULTS_DIR", ROOT / "results"))
VOL = DATA / "vol"
MODEL_DIR = Path(os.environ.get("PDGM_MODEL_DIR", ROOT / "models"))
QC = DATA / "qc"
for _p in (DATA, RES, VOL, QC):
    _p.mkdir(parents=True, exist_ok=True)

# --- Dataset ---
HF_DATASET = "Harithi/UCSF_PDGM"
# CSV klinis resmi TCIA Version 5 (sumber LABEL). Unduh dari halaman koleksi UCSF-PDGM di TCIA
# dan simpan di data/UCSF-PDGM-metadata_v5.csv
CLINICAL_CSV = DATA / "UCSF-PDGM-metadata_v5.csv"
# Bila nama kolom CSV berbeda dari tebakan otomatis, isi manual, mis.:
# CLINICAL_COLS = {"id": "ID", "sex": "Sex", "age": "Age at MRI", "grade": "WHO CNS Grade",
#                  "diagnosis": "Final pathologic diagnosis (WHO 2021)", "idh": "IDH"}
CLINICAL_COLS = {}
# Enam studi follow-up (sesuai catatan TCIA; di v3 diganti nama menjadi <ID utama>_FU...). Dibuang dari kohort.
FOLLOWUP_NUMS = {315, 278, 175, 138, 181, 289}
# Label mask yang ditemukan di data (cek 02_check_images.py). Arti angka mengikuti konvensi BraTS (belum dikonfirmasi).
MASK_LABELS = (1, 2, 4)
SEQS = ["t1", "t1c", "t2"]          # sekuens yang tersedia di versi Hugging Face (tanpa FLAIR)
N_SLICES = 155                       # slice_id 0..154 per volume

# --- Mask ---
# None = otomatis (>127 bila mask tampak 0/255, selain itu >0). Isi angka untuk memaksa.
# Jalankan 02_check_images.py dulu untuk melihat nilai mask yang sebenarnya.
MASK_THRESHOLD = None
MIN_TUMOR_VOXELS = 1000              # pasien dengan mask lebih kecil dikeluarkan di QC
N_QC_PER_CLASS = 10                  # jumlah pasien per kelas untuk gambar overlay QC

# --- Radiomics ---
SPACING = (1.0, 1.0, 1.0)            # ASUMSI 1 mm isotropik (belum terverifikasi). Tulis di limitasi.
BIN_COUNT = 32                       # binCount tetap (aman bila gambar 8-bit)
FEATURE_CLASSES = ["shape", "firstorder", "glcm", "glrlm", "glszm", "gldm", "ngtdm"]

# --- Model / validasi ---
SEED = 42
N_REPEATS = 10                       # pengulangan outer CV
OUTER_FOLDS = 5
INNER_FOLDS = 5
CORR_THRESHOLD = 0.9                 # filter korelasi (Spearman)
RF_TREES = int(os.environ.get("PDGM_RF_TREES", 500))
N_JOBS = -1
N_BOOT = 1000                        # bootstrap untuk CI
N_PERM = 200                         # permutasi untuk permutation test

# --- Model akhir DGR-MRI ---
# DGR-MRI = Extra Trees pada semua fitur radiomik + proporsi label mask.
# CATATAN KEJUJURAN: dipilih SETELAH membandingkan beberapa kandidat pada kohort yang sama,
# sehingga AUC-nya bisa sedikit optimistis. Tulis ini di laporan.
FINAL_MODEL = "dgr_mri"
LABELS = {
    "dgr_mri": "DGR-MRI (Extra Trees)",
    "rf": "Random Forest",
    "svm": "SVM linear",
    "enet": "Logistic Reg. Elastic-Net",
    "knn": "K-Nearest Neighbors",
    "gnb": "Naive Bayes",
    "lbl_only": "Logistic Reg. 3 fitur mask",
    "age_volume": "Usia + volume tumor",
    "age_sex": "Usia + jenis kelamin",
    "volume": "Volume tumor",
    "dummy": "Tebak mayoritas",
}
ALL_MODELS = list(LABELS)            # semua dijalankan oleh 06
