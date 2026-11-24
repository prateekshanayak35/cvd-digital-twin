from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator

from . import auth, counterfactual_service, model_service

auth.init_db()

app = FastAPI(title="Cardiovascular Digital Twin API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: str = Field(pattern=EMAIL_PATTERN, max_length=120)
    password: str = Field(min_length=8, max_length=100)


class LoginRequest(BaseModel):
    email: str = Field(max_length=120)
    password: str = Field(max_length=100)


class Patient(BaseModel):
    age: float = Field(ge=1, le=120)
    gender: int = Field(ge=1, le=2)
    height: float = Field(ge=100, le=220)
    weight: float = Field(ge=30, le=200)
    ap_hi: float = Field(ge=70, le=250)
    ap_lo: float = Field(ge=40, le=150)
    cholesterol: int = Field(ge=1, le=3)
    gluc: int = Field(ge=1, le=3)
    smoke: int = Field(ge=0, le=1)
    alco: int = Field(ge=0, le=1)
    active: int = Field(ge=0, le=1)

    @model_validator(mode="after")
    def check_blood_pressure(self):
        if self.ap_hi <= self.ap_lo:
            raise ValueError("Systolic BP (ap_hi) must be higher than diastolic BP (ap_lo)")
        return self


@app.get("/")
def root():
    return {"message": "Cardiovascular Digital Twin API is running"}


# ---------- Accounts ----------


@app.post("/signup", status_code=201)
def signup(request: SignupRequest):
    email = request.email.strip().lower()
    try:
        user = auth.create_user(request.name.strip(), email, request.password)
    except ValueError:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    return auth.session_for(user)


@app.post("/login")
def login(request: LoginRequest):
    user = auth.authenticate(request.email.strip().lower(), request.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    return auth.session_for(user)


@app.get("/me")
def me(user: dict = Depends(auth.get_current_user)):
    return {"name": user["name"], "email": user["email"]}


# ---------- Risk tools (login required) ----------


@app.post("/predict", dependencies=[Depends(auth.get_current_user)])
def predict(patient: Patient):
    return model_service.predict(patient.model_dump())


@app.post("/explain", dependencies=[Depends(auth.get_current_user)])
def explain(patient: Patient):
    return model_service.explain(patient.model_dump())


@app.post("/counterfactual", dependencies=[Depends(auth.get_current_user)])
def counterfactual(patient: Patient):
    return counterfactual_service.generate(patient.model_dump())