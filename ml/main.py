import os
import logging
import datetime
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
from typing import List, Optional, Any, Union
from groq import Groq

from trust_score import calculate_trust_score, batch_score
from resume_generator import generate_resume, clear_cache, cache_stats
from employee_score import calculate_employee_score
from matching import calculate_match
from sos import trigger_sos
from db_manager import db_manager
import data as dummy_data

# ─────────────────────────────────────────────────────────────
# App Setup
# ─────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Rozgar Sathi — ML Service",
    description="AI-powered APIs: Trust Score, Resume Generator, SOS, Job Matching",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed data on app startup
@app.on_event("startup")
async def startup_event():
    logger.info("Initializing application startup...")
    db_manager.seed_data_if_empty(dummy_data)

# ─────────────────────────────────────────────────────────────
# Models
# ─────────────────────────────────────────────────────────────

class TrustScoreInput(BaseModel):
    isVerified:     bool  = False
    avgRating:      float = Field(default=0, ge=0, le=5)
    totalJobsPosted: int  = Field(default=0, ge=0)
    totalHired:     int   = Field(default=0, ge=0)
    complaints:     int   = Field(default=0, ge=0)
    accountAgeDays: int   = Field(default=0, ge=0)

class UserProfile(BaseModel):
    name:              str
    phone:             str
    skills:            List[str]
    area:              str
    experience:        Optional[Any] = ""
    language:          str = "hindi"
    lat:               float = 0.0
    lng:               float = 0.0
    age:               Optional[int] = None
    education:         str = "Self-taught"
    family_status:     str = ""
    preferred_job_type: str = "Any suitable work"

class JobMatchInput(BaseModel):
    user_skills: List[str]
    job_skills:  List[str]
    user_lat:    float
    user_lng:    float
    job_lat:     float
    job_lng:     float

class SOSInput(BaseModel):
    user_name:         str
    lat:               float
    lng:               float
    emergency_contact: str

class ApplyInput(BaseModel):
    userPhone: str
    jobId: str
    jobTitle: str
    company: str
    method: str 

# ─────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"service": "Rozgar Sathi ML Service", "status": "running"}

@app.post("/trust-score", tags=["Trust"])
async def get_trust_score(data: TrustScoreInput):
    return calculate_trust_score(data.dict())

@app.post("/generate-resume", tags=["Resume"])
async def create_resume(profile: UserProfile):
    result = generate_resume(profile.dict())
    return result

@app.post("/job-match", tags=["Match"])
async def get_job_match(data: JobMatchInput):
    return calculate_match(**data.dict())

@app.post("/sos/trigger", tags=["SOS"])
async def trigger_emergency(data: SOSInput):
    return trigger_sos(**data.dict())

# --- Atlas CRUD ---

@app.get("/jobs", tags=["Atlas"])
def get_jobs():
    return db_manager.get_all_jobs()

@app.get("/jobs/{job_id}", tags=["Atlas"])
def get_job(job_id: str):
    job = db_manager.get_job_by_id(job_id)
    if not job: raise HTTPException(status_code=404, detail="Job not found")
    return job

@app.get("/user/{phone}", tags=["Atlas"])
def get_user(phone: str):
    user = db_manager.get_user_by_phone(phone)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/user/profile", tags=["Atlas"])
def update_user_profile(profile: UserProfile):
    db_manager.upsert_user(profile.dict())
    return {"status": "success"}

@app.post("/jobs", tags=["Atlas"])
async def create_job(request: Request):
    job_data = await request.json()
    job_data["postedDate"] = datetime.datetime.utcnow().strftime("%Y-%m-%d")
    job_data["status"] = "active"
    db_manager.add_job(job_data)
    return {"status": "success", "message": "Job added"}

@app.post("/apply", tags=["Atlas"])
def apply_to_job(data: ApplyInput):
    app_data = data.dict()
    app_data["appliedDate"] = datetime.datetime.now().strftime("%d %b %Y")
    app_data["status"] = "Applied"
    db_manager.apply_to_job(app_data)
    return {"status": "success"}

@app.get("/applications/{phone}", tags=["Atlas"])
def get_user_applications(phone: str):
    return db_manager.get_applications_by_user(phone)

@app.get("/applications/job/{job_id}", tags=["Atlas"])
def get_job_applications(job_id: str):
    return db_manager.get_applications_by_job(job_id)

@app.post("/employer/register", tags=["Atlas"])
def register_employer(data: dict):
    data['joinedAt'] = datetime.datetime.utcnow().isoformat()
    data['isVerified'] = False
    data['trustScore'] = 0
    db_manager.db.employers.update_one(
        {"phone": data["phone"]},
        {"$set": data},
        upsert=True
    )
    return {"success": True}

@app.get("/employer/{phone}", tags=["Atlas"])
def get_employer(phone: str):
    emp = db_manager.db.employers.find_one({"phone": phone}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Not found")
    return emp

@app.get("/admin/stats", tags=["Admin"])
def get_admin_stats():
    try:
        if db_manager.db is None:
            return {"error": "DB not connected"}
        today_str = datetime.datetime.utcnow().strftime("%Y-%m-%d")
        return {
            "total_users": db_manager.db.users.count_documents({}),
            "total_jobs": db_manager.db.jobs.count_documents({}),
            "active_jobs": db_manager.db.jobs.count_documents({"status": "active"}),
            "total_applications": db_manager.db.applications.count_documents({}),
            "total_employers": db_manager.db.employers.count_documents({}),
            "verified_employers": db_manager.db.employers.count_documents({"isVerified": True}),
            "sos_total": db_manager.db.sos_logs.count_documents({}),
            "sos_today": db_manager.db.sos_logs.count_documents({
                "timestamp": {"$gte": today_str}
            })
        }
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    # Clean up any previously started processes
    logger.info("📡 Starting ML Service on http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)
