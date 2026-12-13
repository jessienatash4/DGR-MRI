import datetime
import http.server
import json
import mimetypes
import os
import re
import sys
import threading
from pathlib import Path

PORT = int(os.environ.get("PORT", "8000"))
WEBSITE_DIR = Path(__file__).resolve().parent
REPO_ROOT = WEBSITE_DIR.parent
MODEL_PATH = REPO_ROOT / "models" / "dgr_mri.joblib"
RADIOMICS_CSV = REPO_ROOT / "data" / "radiomics.csv"

# Ensure Windows serves ES modules and stylesheets with valid MIME types
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")

_MODEL_LOCK = threading.Lock()
_MODEL_BUNDLE = None
_MODEL_ERROR = None
_RADIOMICS_INDEX = None


def _get_model_bundle():
    global _MODEL_BUNDLE, _MODEL_ERROR, _RADIOMICS_INDEX
    with _MODEL_LOCK:
        if _MODEL_BUNDLE is not None:
            return _MODEL_BUNDLE, None
        if _MODEL_ERROR is not None:
            return None, _MODEL_ERROR
        try:
            import joblib
            import numpy as np

            if not MODEL_PATH.exists():
                _MODEL_ERROR = f"Model file not found: {MODEL_PATH}"
                return None, _MODEL_ERROR

            bundle = joblib.load(MODEL_PATH)
            _MODEL_BUNDLE = bundle

            # Optionally index data/radiomics.csv by volume_id for exact feature lookup
            if RADIOMICS_CSV.exists():
                try:
                    import pandas as pd

                    df = pd.read_csv(RADIOMICS_CSV, dtype={"volume_id": str})
                    if "volume_id" in df.columns:
                        _RADIOMICS_INDEX = df.set_index("volume_id")
                except Exception:
                    _RADIOMICS_INDEX = None

            return _MODEL_BUNDLE, None
        except Exception as exc:
            _MODEL_ERROR = repr(exc)
            return None, _MODEL_ERROR


def _run_real_prediction(payload: dict) -> dict:
    import numpy as np

    bundle, err = _get_model_bundle()
    if bundle is None:
        return {"ok": False, "error": err or "Model unavailable"}

    cols = bundle["feature_columns"]
    train_mean = np.asarray(bundle["train_mean"], dtype=float)
    train_std = np.asarray(bundle["train_std"], dtype=float)

    # 1. Check if uploaded filename or caseCode matches a real volume_id in data/radiomics.csv
    matched_volume_id = None
    candidates = [
        str(payload.get("volumeId") or ""),
        str(payload.get("caseCode") or ""),
        *(str(v) for v in (payload.get("filenames") or [])),
    ]
    for text in candidates:
        m = re.search(r"(UCSF-PDGM-\d+)", text.upper())
        if m and _RADIOMICS_INDEX is not None and m.group(1) in _RADIOMICS_INDEX.index:
            matched_volume_id = m.group(1)
            break

    if matched_volume_id is not None:
        row = _RADIOMICS_INDEX.loc[matched_volume_id]
        x_vec = np.array([float(row[c]) if c in row and np.isfinite(row[c]) else train_mean[i] for i, c in enumerate(cols)], dtype=float)
        feature_source = f"radiomics.csv ({matched_volume_id})"
    else:
        # Build feature vector from train_mean and override mask label proportions from uploaded/QC mask
        x_vec = train_mean.copy()
        counts = payload.get("maskCounts") or {}
        c1 = float(counts.get("1", counts.get(1, 0)) or 0)
        c2 = float(counts.get("2", counts.get(2, 0)) or 0)
        c4 = float(counts.get("4", counts.get(4, 0)) or 0)
        wt = max(1.0, c1 + c2 + c4)
        frac_map = {
            "lbl__frac_1": c1 / wt,
            "lbl__frac_2": c2 / wt,
            "lbl__frac_4": c4 / wt,
        }
        for i, c in enumerate(cols):
            if c in frac_map:
                x_vec[i] = frac_map[c]
        feature_source = "mask_proportions + radiomics_train_mean"

    X = x_vec.reshape(1, -1)
    p_raw = float(bundle["pipeline"].predict_proba(X)[0, 1])
    q = float(np.clip(p_raw, 1e-6, 1 - 1e-6))
    p_cal = float(1.0 / (1.0 + np.exp(-(bundle["recal_slope"] * np.log(q / (1.0 - q)) + bundle["recal_intercept"]))))

    thr_raw = float(bundle["threshold_raw"])
    qt = float(np.clip(thr_raw, 1e-6, 1 - 1e-6))
    thr_cal = float(1.0 / (1.0 + np.exp(-(bundle["recal_slope"] * np.log(qt / (1.0 - qt)) + bundle["recal_intercept"]))))

    zsc = np.abs((X - train_mean) / np.where(train_std == 0, 1.0, train_std))
    n_out = int(np.nansum(zsc > 6))

    is_grade4 = p_raw >= thr_raw
    return {
        "ok": True,
        "mode": "real_model",
        "modelId": "DGR-MRI-ET-v1.0",
        "predictedClass": "Grade 4" if is_grade4 else "Lower grade",
        "predictedClassDetail": "WHO CNS Grade 4" if is_grade4 else "WHO CNS Grade 2–3",
        "modelScore": round(p_cal, 4),
        "rawScore": round(p_raw, 4),
        "appliedThreshold": f"{thr_cal:.2f} (youden-recal-v1.0)",
        "outOfRangeFeatures": n_out,
        "featureSource": feature_source,
        "inferenceTimestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    request_queue_size = 64
    daemon_threads = True


class DGRMriHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status_code: int, obj: dict):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/health":
            bundle, err = _get_model_bundle()
            self._send_json(200, {
                "ok": bundle is not None,
                "modelPath": str(MODEL_PATH),
                "radiomicsIndexed": _RADIOMICS_INDEX is not None,
                "error": err,
            })
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] == "/api/predict":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length) if length > 0 else b"{}"
                payload = json.loads(raw.decode("utf-8"))
                result = _run_real_prediction(payload)
                self._send_json(200 if result.get("ok") else 500, result)
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": repr(exc)})
            return
        self._send_json(404, {"ok": False, "error": "Not found"})


def main():
    os.chdir(WEBSITE_DIR)
    with ReusableThreadingHTTPServer(("127.0.0.1", PORT), DGRMriHandler) as httpd:
        print(f"DGR-MRI web application + model API running at http://127.0.0.1:{PORT}/", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
            sys.exit(0)


if __name__ == "__main__":
    main()
