from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator

from . import counterfactual_service, model_service

app = FastAPI(title="Cardiovascular Digital Twin API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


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


@app.post("/predict")
def predict(patient: Patient):
    return model_service.predict(patient.model_dump())


@app.post("/explain")
def explain(patient: Patient):
    return model_service.explain(patient.model_dump())


@app.post("/counterfactual")
def counterfactual(patient: Patient):
    return counterfactual_service.generate(patient.model_dump())