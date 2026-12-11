"""Fungsi bantu bersama."""
import inspect
import numpy as np
import pandas as pd
from scipy.stats import rankdata
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_curve

import config as C


# ---------- gambar & mask ----------
def gray(img):
    """PIL/array -> array 2D tanpa mengubah rentang nilai (aman untuk 8/16-bit)."""
    a = np.array(img)
    if a.ndim == 3:
        a = a[..., 0]
    return a


def binarize_mask(m, threshold=None):
    m = np.asarray(m)
    thr = threshold if threshold is not None else C.MASK_THRESHOLD
    if thr is not None:
        return m > thr
    return m > 127 if m.max() >= 200 else m > 0


def label_fractions(raw_mask):
    """Proporsi tiap label mask terhadap whole tumor (tidak bergantung intensitas, kebal terhadap 8-bit)."""
    m = np.asarray(raw_mask)
    wt = float((m > 0).sum())
    out = {}
    for lab in C.MASK_LABELS:
        n = float((m == lab).sum())
        out[f"lbl__frac_{lab}"] = n / wt if wt > 0 else np.nan
    return out


# ---------- tabel data ----------
def load_table():
    """Gabungkan patients.csv + radiomics.csv, buang pasien yang gagal QC."""
    pat = pd.read_csv(C.DATA / "patients.csv", dtype={"volume_id": str, "patient_id": str})
    rad = pd.read_csv(C.DATA / "radiomics.csv", dtype={"volume_id": str})
    df = pat.merge(rad, on="volume_id", how="inner")
    qc = C.DATA / "qc_excluded.csv"
    if qc.exists():
        bad = pd.read_csv(qc, dtype={"volume_id": str}).volume_id
        df = df[~df.volume_id.isin(bad)]
    rad_cols = [c for c in rad.columns if "__original_" in c or c.startswith("lbl__")]
    df = df.reset_index(drop=True)
    df[rad_cols] = df[rad_cols].replace([np.inf, -np.inf], np.nan)
    return df, rad_cols


# ---------- logistic regression lintas versi scikit-learn ----------
def make_lr(penalty, C_=1.0, l1_ratio=0.5, **kw):
    """penalty: 'l1' | 'l2' | 'elasticnet'. Kompatibel dengan API lama dan baru (>=1.8)."""
    params = inspect.signature(LogisticRegression.__init__).parameters
    new_api = params["penalty"].default == "deprecated"
    if new_api:
        ratio = {"l1": 1.0, "l2": 0.0}.get(penalty, l1_ratio)
        solver = "saga" if ratio > 0 else "lbfgs"
        return LogisticRegression(C=C_, l1_ratio=ratio, solver=solver, **kw)
    solver = {"l1": "liblinear", "l2": "lbfgs", "elasticnet": "saga"}[penalty]
    extra = {"l1_ratio": l1_ratio} if penalty == "elasticnet" else {}
    return LogisticRegression(penalty=penalty, C=C_, solver=solver, **extra, **kw)


# ---------- transformer di dalam pipeline (di-fit hanya pada data latih) ----------
class CorrelationFilter(BaseEstimator, TransformerMixin):
    """Buang fitur dengan |Spearman| > threshold terhadap fitur yang sudah dipertahankan."""

    def __init__(self, threshold=0.9):
        self.threshold = threshold

    def fit(self, X, y=None):
        R = np.apply_along_axis(rankdata, 0, X)
        corr = np.atleast_2d(np.abs(np.corrcoef(R, rowvar=False)))
        corr = np.nan_to_num(corr)
        keep = []
        for j in range(X.shape[1]):
            if not keep or corr[j, keep].max() <= self.threshold:
                keep.append(j)
        self.support_ = np.zeros(X.shape[1], dtype=bool)
        self.support_[keep] = True
        return self

    def transform(self, X):
        return X[:, self.support_]

    def get_support(self):
        return self.support_


class L1Selector(BaseEstimator, TransformerMixin):
    """Seleksi fitur dengan L1-logistic regression. Selalu menyisakan >= min_features
    (C dinaikkan bertahap bila terlalu sedikit koefisien non-nol) dan <= max_features."""

    def __init__(self, C=0.1, min_features=3, max_features=30, random_state=0):
        self.C = C
        self.min_features = min_features
        self.max_features = max_features
        self.random_state = random_state

    def fit(self, X, y):
        c, coef = self.C, None
        for _ in range(6):
            m = make_lr("l1", C_=c, class_weight="balanced", max_iter=5000,
                        random_state=self.random_state).fit(X, y)
            coef = np.abs(m.coef_[0])
            if (coef > 1e-8).sum() >= self.min_features:
                break
            c *= 3
        nz = int((coef > 1e-8).sum())
        k = min(X.shape[1], self.max_features, max(self.min_features, nz))
        self.support_ = np.zeros(X.shape[1], dtype=bool)
        self.support_[np.argsort(-coef)[:k]] = True
        return self

    def transform(self, X):
        return X[:, self.support_]

    def get_support(self):
        return self.support_


def selected_with_coefs(pipe, names):
    """Nama fitur yang lolos var/corr/sel + bobot classifier (koefisien atau feature importance, bila ada)."""
    names = np.asarray(names)
    for step in ("var", "corr", "sel"):
        if step in pipe.named_steps:
            names = names[pipe.named_steps[step].get_support()]
    coefs = None
    clf = pipe.named_steps.get("clf")
    if clf is not None and hasattr(clf, "coef_") and clf.coef_.shape[1] == len(names):
        coefs = clf.coef_[0]
    if clf is not None and hasattr(clf, "feature_importances_"):
        coefs = clf.feature_importances_
    return list(names), coefs


def youden_threshold(y, p):
    fpr, tpr, thr = roc_curve(y, p)
    j = tpr - fpr
    j[~np.isfinite(thr)] = -1
    return float(thr[int(np.argmax(j))]) if np.isfinite(thr[int(np.argmax(j))]) else 0.5
