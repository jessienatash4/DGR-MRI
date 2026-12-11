"""Definisi pipeline, grid, dan satu fold nested-CV (dipakai 06, 08, 09, 11)."""
import warnings
import numpy as np
from sklearn.base import clone
from sklearn.exceptions import ConvergenceWarning
from sklearn.calibration import CalibratedClassifierCV
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.feature_selection import VarianceThreshold
from sklearn.model_selection import GridSearchCV, StratifiedGroupKFold, cross_val_predict
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

import config as C
from utils import CorrelationFilter, L1Selector, make_lr, selected_with_coefs, youden_threshold


def rad_pipeline(clf):
    """Semua langkah di-fit hanya pada data latih tiap fold (tidak ada kebocoran)."""
    return Pipeline([
        ("imp", SimpleImputer(strategy="median", keep_empty_features=True)),
        ("var", VarianceThreshold(1e-8)),
        ("sc", StandardScaler()),
        ("corr", CorrelationFilter(C.CORR_THRESHOLD)),
        ("sel", L1Selector(C=0.1, min_features=3, max_features=30)),
        ("clf", clf),
    ])


def clin_pipeline(clf):
    return Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler()), ("clf", clf)])


def tree_pipeline(clf):
    """Model pohon: cukup imputasi; semua fitur dipakai (tanpa seleksi L1)."""
    return Pipeline([("imp", SimpleImputer(strategy="median", keep_empty_features=True)), ("clf", clf)])


def build_models():
    """Mengembalikan dict: nama -> {est, grid, features, track}.
    features: 'rad' | 'lbl' | 'clin:<kolom,kolom>'"""
    m = {
        # ---- model akhir ----
        "dgr_mri": dict(
            est=tree_pipeline(ExtraTreesClassifier(n_estimators=300, class_weight="balanced", random_state=C.SEED)),
            grid={"clf__max_features": ["sqrt", 0.2], "clf__min_samples_leaf": [1, 5]}, features="rad", track=True),
        # ---- baseline wajib ----
        "dummy": dict(est=clin_pipeline(DummyClassifier(strategy="prior")), grid={}, features="clin:age,sex_male"),
        "age_sex": dict(est=clin_pipeline(make_lr("l2", 1.0, class_weight="balanced", max_iter=2000)), grid={}, features="clin:age,sex_male"),
        "volume": dict(est=clin_pipeline(make_lr("l2", 1.0, class_weight="balanced", max_iter=2000)), grid={}, features="clin:log_voxels"),
        "age_volume": dict(est=clin_pipeline(make_lr("l2", 1.0, class_weight="balanced", max_iter=2000)), grid={}, features="clin:age,log_voxels"),
        # ---- baseline "sederhana tapi kuat": hanya 3 proporsi label mask (enhancing/nekrosis/edema) ----
        "lbl_only": dict(est=clin_pipeline(make_lr("l2", 1.0, class_weight="balanced", max_iter=2000)), grid={}, features="lbl"),
        # ---- pembanding: model umum ----
        "enet": dict(
            est=rad_pipeline(make_lr("elasticnet", 1.0, 0.5, class_weight="balanced", max_iter=5000, random_state=C.SEED)),
            grid={"clf__C": [0.01, 0.1, 1.0], "clf__l1_ratio": [0.2, 0.5, 0.8]}, features="rad"),
        "svm": dict(
            est=rad_pipeline(CalibratedClassifierCV(
                LinearSVC(class_weight="balanced", max_iter=20000, dual="auto", random_state=C.SEED),
                method="sigmoid", cv=3)),
            grid={"clf__estimator__C": [0.01, 0.1, 1.0]}, features="rad"),
        "rf": dict(
            est=rad_pipeline(RandomForestClassifier(
                n_estimators=C.RF_TREES, class_weight="balanced_subsample", n_jobs=1, random_state=C.SEED)),
            grid={"clf__max_depth": [3, 5], "clf__min_samples_leaf": [5, 10]}, features="rad"),
        "gnb": dict(est=rad_pipeline(GaussianNB()), grid={}, features="rad"),
        "knn": dict(est=rad_pipeline(KNeighborsClassifier()), grid={"clf__n_neighbors": [5, 11, 21]}, features="rad"),
    }
    return m


def get_features(df, rad_cols, spec):
    """Kembalikan (X, nama_fitur) untuk satu model."""
    df = df.copy()
    df["log_voxels"] = np.log1p(df["tumor_voxels"])
    f = spec["features"]
    if f == "rad":
        cols = rad_cols
    elif f == "lbl":
        cols = [c for c in rad_cols if c.startswith("lbl__")]
    else:
        cols = f.split(":")[1].split(",")
    return df[cols].to_numpy(float), cols


def run_fold(spec, X, y, groups, tr, te, seed, names):
    """Satu fold luar. Peringatan dari worker joblib tidak ikut filter proses utama, jadi di sini
    ConvergenceWarning ditangkap dan DIHITUNG (kolom n_conv_warn di params_<model>.csv), bukan dibiarkan membanjiri terminal."""
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        te_, p, thr, feats, params = _run_fold(spec, X, y, groups, tr, te, seed, names)
    params = dict(params)
    params["n_conv_warn"] = sum(issubclass(w.category, ConvergenceWarning) for w in caught)
    params["n_other_warn"] = sum(not issubclass(w.category, ConvergenceWarning) for w in caught)
    return te_, p, thr, feats, params


def _run_fold(spec, X, y, groups, tr, te, seed, names):
    """Tuning di inner CV, prediksi fold uji, threshold dari prediksi inner out-of-fold."""
    inner = list(StratifiedGroupKFold(C.INNER_FOLDS, shuffle=True, random_state=seed)
                 .split(X[tr], y[tr], groups[tr]))
    if spec["grid"]:
        gs = GridSearchCV(clone(spec["est"]), spec["grid"], scoring="roc_auc", cv=inner, n_jobs=1, refit=True)
        gs.fit(X[tr], y[tr])
        best, params = gs.best_estimator_, gs.best_params_
    else:
        best, params = clone(spec["est"]).fit(X[tr], y[tr]), {}
    p = best.predict_proba(X[te])[:, 1]
    p_in = cross_val_predict(clone(best), X[tr], y[tr], cv=inner, method="predict_proba")[:, 1]
    thr = youden_threshold(y[tr], p_in)          # threshold hanya dari data latih
    feats = None
    if spec.get("track"):
        n, c = selected_with_coefs(best, names)
        feats = list(zip(n, c if c is not None else [np.nan] * len(n)))
    return te, p, thr, feats, params


def build_dgr_mri():
    """Spesifikasi model akhir DGR-MRI (pipeline + grid hiperparameter untuk tuning di inner CV)."""
    return build_models()[C.FINAL_MODEL]
