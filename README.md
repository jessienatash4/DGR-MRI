# DGR-MRI

**Diffuse Glioma Radiomics for MRI-Based Grading**

A patient-level radiomics and machine-learning pipeline for exploratory classification of adult diffuse glioma as **WHO CNS grade 2–3 (lower-grade)** or **grade 4** using preoperative 3-T MRI.

DGR-MRI uses conventional T1, T1c, and T2 sequences together with tumor-segmentation-mask features. The project is intended for research and decision-support prototyping, not as a replacement for histopathological or molecular diagnosis.

## Project Team

| Role | Contributor |
|---|---|
| **Team Leader** | Jessie Natasha ([@jessienatash4](https://github.com/jessienatash4)) |
| Team Member | [@mutiarabatuah14-svg](https://github.com/mutiarabatuah14-svg) |
| Team Member | [@failaputrisutanpanduko-hub](https://github.com/failaputrisutanpanduko-hub) |
| Team Member | [@mirnaazizah011](https://github.com/mirnaazizah011) |

## Background

Preoperative MRI is routinely used to assess glioma location and extent, but definitive diagnosis and grading still depend on tissue and molecular assessment. Radiomics converts image intensity, texture, and shape into quantitative features that can be evaluated using machine learning. This project examines whether conventional MRI features and tumor-mask compartment proportions can distinguish lower-grade diffuse glioma from grade 4, and whether image-derived features add information beyond simple clinical and volumetric baselines.

The study uses the public **UCSF Preoperative Diffuse Glioma MRI (UCSF-PDGM)** dataset. Image slices and masks are obtained from the Hugging Face copy, while WHO grade and clinical labels are curated from the official TCIA version-5 metadata.

## Objectives

- Build a reproducible patient-level cohort from UCSF-PDGM and TCIA v5 metadata.
- Extract 3D radiomics from T1, T1c, and T2 MRI and calculate tumor-mask label proportions.
- Evaluate DGR-MRI (Extra Trees) against standard classifiers and simple baselines with patient-grouped nested cross-validation.
- Examine feature contribution, calibration, subgroup performance, and potential leakage through ablation, bootstrap, permutation testing, and similarity auditing.

## Dataset

- **Image and mask source:** [Harithi/UCSF_PDGM on Hugging Face](https://huggingface.co/datasets/Harithi/UCSF_PDGM)
- **Clinical metadata:** [UCSF-PDGM on TCIA](https://www.cancerimagingarchive.net/collection/ucsf-pdgm/) (version 5; DOI: [10.7937/tcia.bdgf-8v37](https://doi.org/10.7937/tcia.bdgf-8v37))
- **Sequences used:** T1, T1c, and T2. FLAIR is not included in the public image copy used in this pipeline.
- **Final cohort:** 494 unique preoperative patients: 98 lower-grade (56 grade 2 and 42 grade 3) and 396 grade 4. Six follow-up scans were removed, followed by one mask-QC exclusion.

The dataset itself is not bundled in this repository. The user must obtain the official TCIA v5 clinical metadata and place it in `data/` as described below. Image data are loaded by the pipeline from Hugging Face.

## Method

The pipeline consists of the following stages:

1. **Cohort construction:** match image identifiers to TCIA v5 clinical metadata; exclude follow-up scans and cases without the required data.
2. **Volume reconstruction and QC:** rebuild 3D volumes (155 × 240 × 240 voxels), check mask labels and intensities, and retain masks with at least 1,000 tumor voxels and at least 90% of mask voxels inside the brain region.
3. **Preprocessing:** normalize each MRI sequence per patient using brain voxels with intensity above zero. The pipeline assumes 1-mm isotropic spacing; this assumption has not been independently verified for every image.
4. **Feature extraction:** use PyRadiomics on original 3D images with a bin width/count setting of 32 and no image filters. The feature vector contains 14 shape features, 54 first-order features, 225 texture features, and 3 proportions for mask labels 1, 2, and 4 (296 features total). The semantic meaning of labels 1, 2, and 4 in this data copy has not been independently confirmed, so they are retained as numeric labels.
5. **Modeling:** DGR-MRI uses Extra Trees with 300 trees, median imputation, and `class_weight="balanced"`; it does not apply scaling or feature selection. The tuned parameters are `max_features` (`sqrt` or `0.2`) and `min_samples_leaf` (`1` or `5`). Five comparison classifiers are Elastic-Net Logistic Regression, Linear SVM, Random Forest, Gaussian Naive Bayes, and K-Nearest Neighbors. Comparator preprocessing (including variance filtering, standardization, correlation filtering, and L1-based feature selection where applicable) is fitted within training folds. Five baselines include majority class, age plus sex, tumor volume, age plus tumor volume, and the three mask proportions.
6. **Validation:** repeated nested stratified group 5-fold cross-validation with 10 repetitions. Folds are grouped by patient. Hyperparameters and Youden thresholds are selected using training data only. Bootstrap confidence intervals use 1,000 patient-level resamples; the label-permutation test uses 200 permutations.

## Main Results

The primary benchmark is reported in `results/tabel_perbandingan.md` and `results/tabel_perbandingan.csv`.

| Model | ROC-AUC | Balanced accuracy |
|---|---:|---:|
| **DGR-MRI (Extra Trees)** | **0.979** (95% CI 0.968–0.989) | **0.924** |
| Random Forest | 0.977 | 0.928 |
| Logistic Regression (3 mask proportions) | 0.976 | 0.921 |
| Linear SVM | 0.970 | 0.919 |
| Elastic-Net Logistic Regression | 0.965 | 0.918 |
| K-Nearest Neighbors | 0.961 | 0.906 |
| Gaussian Naive Bayes | 0.958 | 0.911 |
| Age + tumor volume | 0.841 | 0.744 |
| Age + sex | 0.800 | 0.752 |
| Tumor volume | 0.689 | 0.665 |
| Majority-class baseline | 0.493 | 0.500 |

At the training-derived Youden threshold, DGR-MRI achieved 91.5% accuracy, 90.8% sensitivity for grade 4, 94.0% specificity for lower-grade, and macro-F1 of 0.879. Its AUC was higher than Linear SVM, Elastic-Net, KNN, and Gaussian Naive Bayes, while the differences from Random Forest and the three-feature mask baseline were not statistically significant.

### Feature Ablation and Reliability Checks

The current `results/audit_ablation.csv` contains a secondary three-repeat nested-CV ablation:

| Feature subset | Features | Mean AUC | SD |
|---|---:|---:|---:|
| All features (radiomics + mask proportions) | 296 | 0.9802 | 0.0013 |
| Mask proportions only | 3 | 0.9749 | 0.0020 |
| Without shape and mask proportions | 279 | 0.9720 | 0.0014 |
| Without mask proportions | 293 | 0.9707 | 0.0028 |
| T1c intensity + texture | 93 | 0.9656 | 0.0024 |
| First-order only | 54 | 0.9600 | 0.0018 |
| Texture only | 225 | 0.9557 | 0.0010 |
| T2 intensity + texture | 93 | 0.8559 | 0.0110 |
| T1 intensity + texture | 93 | 0.8022 | 0.0028 |
| Shape only | 14 | 0.7485 | 0.0121 |

The ablation results show that both image radiomics and mask proportions contain predictive information. Removing mask proportions retained an AUC of 0.9707, while mask proportions alone achieved 0.9749. Among single-sequence feature subsets, T1c achieved the highest AUC (0.9656). The 3-repeat ablation is a secondary analysis and should not be compared as though it were the primary 10-repeat benchmark.

### Calibration and Subgroup Analysis

In `results/summary.csv`, DGR-MRI has a raw Brier score of 0.0449, calibration slope of 1.5623, and intercept of −0.2358. After logistic recalibration, the Brier score is 0.0434, slope is 0.9645, and intercept is 0.0235. The full-cohort final-model metadata records a training-derived Youden threshold corresponding to calibrated probability 0.736; using a fixed 0.5 threshold reduced nested-CV balanced accuracy from 0.924 to 0.888.

Post-hoc correct-prediction proportions were 0.941 for IDH-wildtype glioblastoma, 0.943 for IDH-wildtype astrocytoma, 0.786 for IDH-mutant astrocytoma, 0.941 for the overall IDH-wildtype group, and 0.813 for the overall IDH-mutant group. These exploratory subgroups should be interpreted with their sample sizes and confidence intervals in `results/subgroup_posthoc.csv`.

The 200-label permutation test reported an observed AUC of 0.979 (null mean 0.496; SD 0.038; range 0.396–0.610; p < 0.005). The feature-similarity audit found no exact duplicate feature rows (median nearest-neighbor distance 10.80; minimum 6.56). These checks support the analysis but do not prove that every possible source of leakage or bias has been eliminated.

## Installation

Python 3.10 or 3.11 is recommended. From the repository root:

```bash
python -m venv .venv
```

Activate the environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Install dependencies:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## Data Setup

1. Download the **TCIA UCSF-PDGM version-5 clinical metadata CSV** and save it as:

   ```text
   data/UCSF-PDGM-metadata_v5.csv
   ```

2. The scripts load image slices and masks from the Hugging Face dataset `Harithi/UCSF_PDGM` using the `datasets` library.
3. Keep downloaded images, reconstructed volumes, and patient-level feature tables in the local `data/` directory. Large data files are not intended to be committed to GitHub.

## Running the Pipeline

### From Raw Image Data

Run the data-preparation and feature-extraction scripts in order:

```bash
python 01_build_patient_table.py
python 02_check_images.py
python 02b_check_intensity_scaling.py
python 03_build_volumes.py
python 04_qc_masks.py
python 05_extract_radiomics.py
```

Then run model training, evaluation, visualization, and final-model fitting:

```bash
python run_all.py
```

`run_all.py` expects `data/patients.csv` and `data/radiomics.csv` to exist. It runs model training/evaluation and final-model steps; it does **not** rebuild the cohort, volumes, or radiomic features (steps 01–05).

### From Precomputed Feature Tables

Place compatible `patients.csv` and `radiomics.csv` files in `data/`, then run:

```bash
python run_all.py
```

The feature table must contain the same 296 predictors and patient identifiers used by the training pipeline.

### Optional Reliability Analyses

```bash
python 08_permutation_test.py
python 09_leakage_audit.py --repeats 3
```

The permutation test reruns nested cross-validation for each permutation and may be computationally expensive. The leakage-audit script creates the feature-ablation and feature-similarity outputs.

## Prediction

A fitted model and matching feature table are required. Example:

```bash
python 12_predict.py --features data/radiomics.csv --id UCSF-PDGM-0004
```

The script also contains an `.npz` input route, but that route has not been fully validated in the development environment. For a new clinical dataset, reproduce the exact volume reconstruction, normalization, spacing, mask-QC, and feature-extraction settings before attempting prediction. Do not use the output as a standalone clinical diagnosis.

## Repository Structure

```text
DGR-MRI/
├── 01_build_patient_table.py       # Patient table and labels
├── 02_check_images.py              # Image and mask inspection
├── 02b_check_intensity_scaling.py  # Intensity-range checks
├── 03_build_volumes.py              # 3D volume reconstruction
├── 04_qc_masks.py                   # Mask quality control
├── 05_extract_radiomics.py          # 3D PyRadiomics extraction
├── 06_run_models.py                 # Repeated nested cross-validation
├── 07_evaluate.py                   # Metrics, bootstrap, comparisons
├── 08_permutation_test.py           # Label permutation test
├── 09_leakage_audit.py              # Similarity audit and feature ablation
├── 10_visualisasi.py                # Result figures
├── 11_train_final_model.py          # Final model and metadata
├── 12_predict.py                    # Prediction interface
├── config.py / models.py / utils.py # Configuration and shared functions
├── data/                            # Local datasets and feature tables
├── models/                          # Trained model and metadata
├── results/                         # Tables, metrics, and figures
└── website/                         # Local web prototype
```

## Important Limitations and Interpretation

- This is a retrospective, single-center internal evaluation using UCSF-PDGM; external multi-center validation is required.
- The task is binary classification (WHO grade 2–3 vs grade 4), not a complete WHO integrated diagnosis. MRI radiomics cannot replace tissue histopathology or molecular testing.
- Only T1, T1c, and T2 are used; FLAIR is unavailable in the image copy used here.
- The model depends on the quality and consistency of tumor masks. The semantic mapping of mask labels 1, 2, and 4 has not been independently verified in this copy.
- The 1-mm isotropic spacing assumption should be checked against image metadata before external use.
- Extra Trees was selected after benchmarking candidate models on the same cohort, so model-selection optimism is possible.
- `results/summary.csv` currently includes the `dgr_mri` row and the calibrated probability metrics. Use it for Brier score, calibration slope/intercept, and threshold-related results; use `results/tabel_perbandingan.md/.csv` for the rounded model-comparison table. Keep both outputs synchronized whenever the evaluation pipeline is rerun.

## Citation

Calabrese, E. et al. (2022). *The University of California San Francisco Preoperative Diffuse Glioma MRI (UCSF-PDGM) Dataset*. **Radiology: Artificial Intelligence**, 4(6). https://doi.org/10.1148/ryai.220058

For this project, please cite the repository and the original UCSF-PDGM dataset paper when using the pipeline or data.
