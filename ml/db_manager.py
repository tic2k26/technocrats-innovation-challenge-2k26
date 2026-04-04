import os
import logging
import datetime
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

ATLASDB_URL = os.getenv("ATLASDB_URL")
logger = logging.getLogger(__name__)

class DBManager:
    def __init__(self):
        self.db = None
        if not ATLASDB_URL:
            logger.error("ATLASDB_URL not set in .env")
            return
        try:
            self.client = MongoClient(ATLASDB_URL, serverSelectionTimeoutMS=5000)
            # Try both common DB names — employer might use either
            # Ping to verify connection
            self.client.admin.command('ping')
            # Use the shared employer DB (check Atlas — try 'xezovate' first, then 'rozgar_sathi')
            self.db = self.client['xezovate']
            logger.info("✅ Connected to MongoDB Atlas (xezovate db)")
        except Exception as e:
            logger.error(f"❌ MongoDB connection failed: {e}")
            self.db = None

    # ─── Users ───────────────────────────────────────────────
    def get_user_by_phone(self, phone):
        if self.db is None: return None
        return self.db.users.find_one({"phone": phone}, {"_id": 0})

    def upsert_user(self, profile: dict):
        try:
            self.db.users.update_one(
                {"phone": profile["phone"]},
                {"$set": {
                    **profile,
                    "updatedAt": datetime.datetime.utcnow().isoformat()
                }},
                upsert=True
            )
            return True
        except Exception as e:
            logger.error(f"upsert_user error: {e}")
            return False

    # ─── Jobs ────────────────────────────────────────────────
    def get_all_jobs(self):
        try:
            result = []
            # Try 'jobs' collection (employer side posts here)
            for job in list(self.db.jobs.find({"status": "active"})):
                job["_id"] = str(job["_id"])  # Convert ObjectId to string
                result.append(job)
            # If no active jobs, try without status filter (employer may not set status)
            if not result:
                for job in list(self.db.jobs.find({})):
                    job["_id"] = str(job["_id"])
                    result.append(job)
            return result
        except Exception as e:
            logger.error(f"get_all_jobs error: {e}")
            return []

    def get_job_by_id(self, job_id: str):
        if self.db is None: return None
        try:
            from bson import ObjectId
            # Try by ObjectId first, then by string _id field
            job = self.db.jobs.find_one({"_id": ObjectId(job_id)})
            if not job:
                job = self.db.jobs.find_one({"_id": job_id})
            if job:
                job["_id"] = str(job["_id"])
            return job
        except Exception:
            job = self.db.jobs.find_one({"_id": job_id}, {"_id": 0})
            return job

    def add_job(self, job_data: dict):
        if self.db is None: return
        self.db.jobs.insert_one(job_data)

    # ─── Applications ─────────────────────────────────────────
    def get_applications_by_user(self, user_phone: str):
        if self.db is None: return []
        return list(self.db.applications.find({"userPhone": user_phone}, {"_id": 0}))

    def get_applications_by_job(self, job_id: str):
        if self.db is None: return []
        apps = list(self.db.applications.find({"jobId": job_id}, {"_id": 0}))
        
        # Enrich with user details if possible
        for app in apps:
            user = self.get_user_by_phone(app.get("userPhone"))
            if user:
                app["userName"] = user.get("name", "Unknown User")
                app["userSkills"] = user.get("skills", [])
            else:
                app["userName"] = "Unknown User"
                app["userSkills"] = []
        return apps

    def apply_to_job(self, app_data: dict):
        try:
            # Prevent duplicate applications
            existing = self.db.applications.find_one({
                "userPhone": app_data["userPhone"],
                "jobId": app_data["jobId"]
            })
            if existing:
                return {"status": "already_applied"}
            
            app_data["appliedAt"] = datetime.datetime.utcnow().isoformat()
            self.db.applications.insert_one(app_data)
            return {"status": "success"}
        except Exception as e:
            logger.error(f"apply_to_job error: {e}")
            return {"status": "error", "message": str(e)}

    # ─── SOS Logs ─────────────────────────────────────────────
    def log_sos(self, sos_data: dict):
        try:
            if self.db is None: return False
            self.db.sos_logs.insert_one(sos_data)
            return True
        except Exception as e:
            logger.error(f"log_sos error: {e}")
            return False

    # ─── Seeding ──────────────────────────────────────────────
    def seed_data_if_empty(self, dummy_data):
        if self.db is None: return
        try:
            if self.db.jobs.count_documents({}) == 0:
                self.db.jobs.insert_many(dummy_data.JOBS)
                logger.info(f"✅ Seeded {len(dummy_data.JOBS)} jobs")
            else:
                logger.info(f"ℹ️  Jobs already in DB ({self.db.jobs.count_documents({})} found) — skipping seed")
            
            if self.db.users.count_documents({}) == 0 and hasattr(dummy_data, 'USERS') and dummy_data.USERS:
                self.db.users.insert_many(dummy_data.USERS)
                logger.info("✅ Seeded users")
        except Exception as e:
            logger.error(f"seed_data_if_empty error: {e}")

db_manager = DBManager()
