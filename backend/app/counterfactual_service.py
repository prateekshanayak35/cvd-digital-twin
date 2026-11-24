from pathlib import Path

import dice_ml
import pandas as pd

from . import model_service

DATA_FILE = Path(__file__).resolve().parent.parent / "ml" / "data" / "cardio_clean.csv"
TARGET = "cardio"
FEATURES = model_service.FEATURES
CONTINUOUS = ["age_years", "height", "weight", "ap_hi", "ap_lo"]
CATEGORICAL = ["gender", "cholesterol", "gluc", "smoke", "alco", "active"]
MAX_OPTIONS = 3

_df = pd.read_csv(DATA_FILE)


class _ModelWrapper:
    """Makes sure DiCE always passes numbers in the right column order."""

    def _prep(self, X):
        if not isinstance(X, pd.DataFrame):
            X = pd.DataFrame(X, columns=FEATURES)
        return X[FEATURES].astype(float)

    def predict_proba(self, X):
        return model_service.model.predict_proba(self._prep(X))

    def predict(self, X):
        return model_service.model.predict(self._prep(X))


# Set up DiCE once, when the API starts
_data = dice_ml.Data(
    dataframe=_df, continuous_features=CONTINUOUS, outcome_name=TARGET
)
_dice = dice_ml.Dice(
    _data, dice_ml.Model(model=_ModelWrapper(), backend="sklearn"), method="random"
)


def _clean(value):
    value = float(value)
    return int(value) if value == int(value) else round(value, 1)


def _build_rules(row):
    """Decide what may change. Age, gender and height never change,
    and only improvements are allowed."""
    permitted, vary = {}, []

    def add_range(col, lowest):
        current = float(row[col])
        low = max(lowest, float(_df[col].min()))
        high = min(current, float(_df[col].max()))
        if low < high:
            permitted[col] = [round(low, 1), round(high, 1)]
            vary.append(col)

    add_range("ap_hi", max(90, float(row["ap_hi"]) - 40))
    add_range("ap_lo", max(60, float(row["ap_lo"]) - 25))
    add_range("weight", float(row["weight"]) * 0.85)

    # DiCE stores category values as text, so these options are strings
    for col, lowest in {"cholesterol": 1, "gluc": 1, "smoke": 0, "alco": 0}.items():
        options = [str(v) for v in range(lowest, int(row[col]) + 1)]
        if len(options) > 1:
            permitted[col] = options
            vary.append(col)

    if int(row["active"]) == 0:
        permitted["active"] = ["0", "1"]
        vary.append("active")

    return permitted, vary


def generate(patient: dict) -> dict:
    frame = model_service.to_frame(patient)
    row = frame.iloc[0]
    base_risk = float(model_service.model.predict_proba(frame)[0][1])

    answer = {
        "risk_percent": round(base_risk * 100, 1),
        "risk_level": model_service.risk_level(base_risk),
        "message": "",
        "options": [],
    }

    if base_risk < 0.5:
        answer["message"] = "The predicted risk is already below 50%, so no changes are needed."
        return answer

    permitted, vary = _build_rules(row)
    if not vary:
        answer["message"] = "No changeable factors are available for this patient."
        return answer

    # DiCE needs the category columns as text
    query = frame.copy()
    query[CATEGORICAL] = query[CATEGORICAL].astype(int).astype(str)

    result = _dice.generate_counterfactuals(
        query,
        total_CFs=6,
        desired_class=0,
        features_to_vary=vary,
        permitted_range=permitted,
        random_seed=42,
    )
    cfs = result.cf_examples_list[0].final_cfs_df

    options, seen = [], set()
    if cfs is not None:
        for _, cf in cfs.iterrows():
            cf = cf[FEATURES].astype(float)
            cf["ap_hi"] = round(cf["ap_hi"])
            cf["ap_lo"] = round(cf["ap_lo"])
            cf["weight"] = round(cf["weight"], 1)
            if cf["ap_hi"] <= cf["ap_lo"]:
                continue

            new_risk = float(model_service.model.predict_proba(cf.to_frame().T)[0][1])
            if new_risk >= base_risk:
                continue

            changes = [
                {
                    "feature": col,
                    "label": model_service.LABELS[col],
                    "from": _clean(row[col]),
                    "to": _clean(cf[col]),
                }
                for col in FEATURES
                if abs(cf[col] - float(row[col])) > 1e-9
            ]
            key = tuple((c["feature"], c["to"]) for c in changes)
            if not changes or key in seen:
                continue
            seen.add(key)

            options.append({
                "new_risk_percent": round(new_risk * 100, 1),
                "risk_level": model_service.risk_level(new_risk),
                "reduction_points": round((base_risk - new_risk) * 100, 1),
                "changes": changes,
            })

    # Prefer options with the fewest changes, then the lowest risk
    options.sort(key=lambda o: (len(o["changes"]), o["new_risk_percent"]))
    answer["options"] = options[:MAX_OPTIONS]

    if not answer["options"]:
        answer["message"] = "No realistic changes were found that lower this patient's risk."
    return answer