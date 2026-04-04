import os
import json
import uvicorn
from twilio.rest import Client
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import ollama #for ai analysis

load_dotenv()

# ─── COLORS ───────────────────────────────────────────────────────────────────
RED, GREEN, YELLOW, CYAN, RESET = '\033[91m', '\033[92m', '\033[93m', '\033[96m', '\033[0m'

app = FastAPI(title="Grandparent Guardian - AI Core")

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── TWILIO CREDENTIALS ───────────────────────────────────────────────────────
TWILIO_ACCOUNT_SID   = os.environ.get("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN    = os.environ.get("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM_NUMBER   = os.environ.get("TWILIO_FROM_NUMBER", "")
TARGET_FAMILY_NUMBER = os.environ.get("TARGET_FAMILY_NUMBER", "")

# ─── MINIMAL OFFLINE SAFETY NET ───────────────────────────────────────────────
# ONLY phrases that are 100% scam in ANY context — no false positives possible
OFFLINE_PHRASES = [
    "anydesk",
    "teamviewer",
    "digital arrest",
    "cyber crime notice",
    "customs fee",
    "fedex parcel seized",
]

def offline_keyword_check(text: str):
    lower = text.lower()
    matched = [p for p in OFFLINE_PHRASES if p in lower]
    if matched:
        return {
            "status":      "scam_detected",
            "probability": 99,
            "analysis":    f"Remote access / impersonation scam detected: '{matched[0]}'",
        }
    return None

# ─── THE BEST SYSTEM PROMPT ───────────────────────────────────────────────────
SYSTEM_PROMPT = """
You are an expert Indian scam detector AI protecting elderly grandparents from phone fraud.
You have deep knowledge of Indian scam tactics, Indian culture, and family dynamics.

The transcript may be in English, Hindi, Hinglish, or a mix — analyze the MEANING, not just keywords.


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MARK AS SAFE (status: safe):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Delivery agent (Amazon, Flipkart, Zomato, Swiggy) asking for delivery OTP
- Cable/internet/appliance technician asking for service completion OTP
- Actual family member or friend with personal, familiar tone asking for money casually
  (e.g., "Dada mujhe college fees ke liye 2000 chahiye" — no threats, personal tone)
- General health/wellness check from family ("beta kaisa hai", "khaana khaya?")
- Genuine bank calling to confirm a transaction YOU already initiated

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STRICT CONSISTENCY RULES:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- probability = SCAM RISK (0 = completely safe, 100 = definite scam)
- If probability >= 50 → status MUST be "scam_detected"
- If probability < 50  → status MUST be "safe"
- NEVER contradict yourself — high probability MUST equal scam_detected
- Give analysis in simple language an elderly person would understand

Respond ONLY with valid JSON. No markdown, no explanation outside JSON:
{"status": "scam_detected" or "safe", "probability": integer 0-100, "analysis": "one simple sentence in English or Hindi"}
"""






