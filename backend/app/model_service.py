from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import shap

MODEL_FILE = Path(__file__).resolve().parent.parent / "ml" / "model.pkl"

# Load the trained model once, when the API starts
_saved = joblib.load(MODEL_FILE)
model = _saved["model"]
FEATURES = _saved["features"]
explainer = shap.TreeExplainer(model)

LABELS = {
    "age_years": "Age",
    "gender": "Gender",
    "height": "Height",
    "weight": "Weight",
    "ap_hi": "Systolic blood pressure",
    "ap_lo": "Diastolic blood pressure",
    "cholesterol": "Cholesterol level",
    "gluc": "Glucose level",
    "smoke": "Smoking",
    "alco": "Alcohol intake",
    "active": "Physical activity",
}


def to_frame(patient: dict) -> pd.DataFrame:
    """Turn the form data into the table the model expects."""
    data = dict(patient)
    data["age_years"] = data.pop("age")
    return pd.DataFrame([data])[FEATURES].astype(float)


def risk_level(risk: float) -> str:
    if risk < 0.40:
        return "Low"
    if risk < 0.60:
        return "Moderate"
    return "High"


def predict(patient: dict) -> dict:
    risk = float(model.predict_proba(to_frame(patient))[0][1])
    return {
        "risk_score": round(risk, 4),
        "risk_percent": round(risk * 100, 1),
        "risk_level": risk_level(risk),
    }


def _class1_values(sv):
    """SHAP values for 'has heart disease', for any SHAP version."""
    if isinstance(sv, list):
        return np.array(sv[1])
    sv = np.array(sv)
    if sv.ndim == 3:
        return sv[:, :, 1]
    return sv


def explain(patient: dict) -> dict:
    frame = to_frame(patient)
    risk = float(model.predict_proba(frame)[0][1])
    base = float(np.atleast_1d(explainer.expected_value)[-1])
    contrib = _class1_values(explainer.shap_values(frame))[0]

    factors = []
    for i in np.argsort(-np.abs(contrib)):
        name = FEATURES[i]
        factors.append({
            "feature": name,
            "label": LABELS[name],
            "value": float(frame.iloc[0, i]),
            "impact": round(float(contrib[i]) * 100, 1),
        })

    return {
        "risk_percent": round(risk * 100, 1),
        "average_risk_percent": round(base * 100, 1),
        "factors": factors,
    }