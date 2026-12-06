# AI-Enabled Counterfactual Digital Twin for Cardiovascular Risk

A web application that builds a personalized "digital twin" of a patient's cardiovascular health. It estimates risk with a Random Forest model, explains the estimate with explainable AI (SHAP), and uses counterfactual AI (DiCE) to simulate "what if" changes and suggest realistic ways to lower the risk.

> **Educational prototype.** It is not a medical device and does not replace advice from a doctor.

## Features

- **Risk estimate** with a gauge and a Low / Moderate / High label
- **Explainable AI:** a bar chart and plain-English sentences showing which factors raise or lower the risk, in points of risk
- **Counterfactual AI:** realistic changes (for example lower blood pressure, lower cholesterol) that would bring a high-risk patient below 50%
- **Live what-if sliders:** change blood pressure, weight, cholesterol, glucose, smoking, alcohol or activity, and the risk, explanation and suggestions all update
- **User accounts:** sign-up and login with hashed passwords and signed login tokens
- **Intro animation:** gold sparkles gather into an anatomical heart; a small still heart stays in the corner of the home screen

## How it works

| Part | What it does |
|---|---|
| Dataset | Cardiovascular Disease dataset (70,000 patient records, Kaggle). 68,610 records remain after removing impossible values such as a blood pressure of 16,020 |
| Model | Random Forest (200 trees, max depth 12). On unseen test data: accuracy 73.6%, ROC-AUC 0.801 |
| Explainable AI | SHAP `TreeExplainer` shows how much each factor moves the risk for one patient |
| Counterfactual AI | DiCE (`random` method) searches for lower-risk versions of the patient. Age, gender and height never change, and only improvements are allowed |
| Backend | FastAPI, SQLite for users, PyJWT tokens, scrypt password hashing |
| Frontend | React 19 and Vite, with a canvas animation (no extra animation libraries) |

## Project structure

```
backend/
  app/
    main.py                  API endpoints
    auth.py                  accounts, password hashing, tokens
    model_service.py         prediction and SHAP explanation
    counterfactual_service.py  DiCE counterfactuals
  ml/
    prepare_data.py          cleans the dataset
    train.py                 trains and saves the Random Forest
    explain.py               SHAP demo script
    counterfactual_dice.py   DiCE demo script
    data/                    cardio_train.csv and cardio_clean.csv
  requirements.txt
frontend/
  src/                       React app (intro, login, home, results)
```

## Run it on your computer

You need **Python 3.10 or newer** and **Node.js (LTS)**.

### 1. Backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python ml\prepare_data.py
python ml\train.py
uvicorn app.main:app --reload --reload-dir app
```

`prepare_data.py` creates the cleaned dataset and `train.py` creates the trained model (`model.pkl`). The model file is not stored on GitHub, so you create it once with these two commands. The API runs at http://127.0.0.1:8000 and its interactive documentation is at http://127.0.0.1:8000/docs.

### 2. Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 (the backend only accepts requests from this address).

### 3. Use it

1. Watch the intro, then click **Sign up** and create an account
2. Click **Use sample patient** and then **Calculate risk**
3. Move the **What if...** sliders and watch the risk, the explanation and the suggested changes update

## API endpoints

| Endpoint | Login needed | Purpose |
|---|---|---|
| `POST /signup` | no | create an account |
| `POST /login` | no | log in and receive a token |
| `GET /me` | yes | who is logged in |
| `POST /predict` | yes | risk estimate for a patient |
| `POST /explain` | yes | SHAP explanation of the estimate |
| `POST /counterfactual` | yes | realistic changes that lower the risk |

## Limitations

- **Accuracy is about 74%.** The dataset has only a few simple measurements per patient, so this is the ceiling for this model, not a bug.
- **Smoking appears to lower risk in this data.** Smoking and alcohol are self-reported in the dataset, and smokers there happen to show slightly less disease (46.8% vs 49.7%). The app says so and warns against reading it as a benefit.
- **Counterfactuals are suggestions from a statistical model**, not medical advice. They show what the model would predict, not what would happen to a real patient.
- Suggestions are only searched for patients whose predicted risk is 50% or higher.
- Passwords are hashed and logins use signed tokens, but this prototype has no rate limiting, email verification or password reset.

## Dataset

Cardiovascular Disease dataset, 70,000 records of patient measurements and a diagnosis label, from Kaggle.
