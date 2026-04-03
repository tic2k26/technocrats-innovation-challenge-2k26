"""
SHEild AI — FastAPI ML Risk Engine v3.1
========================================
Trained on 4,856 records | 38 features | 34 police stations | 2020-2023
Accuracy: 92.39% | CV F1: 0.941 ± 0.004

Run : uvicorn main:app --reload --host 0.0.0.0 --port 8000
Docs: http://localhost:8000/docs

v3.1 Changes
------------
- Fixed Pydantic v2 validators (@field_validator + @classmethod)
- Null-safe zone feature parsing (NaN / None guards everywhere)
- Startup file-existence checks with clear error messages
- find_nearest_zone now handles empty zone_lookup gracefully
- Per-waypoint try/except inside safe-route scoring
- Added /api/safe-route/find  — give origin + destination, get ranked routes
- Added /api/safe-route/corridor — heat-map grid of risk around a path
- Added /api/alerts — active zone alerts for a radius
"""

import os
import warnings
import numpy as np
from math import radians, cos, sin, asin, sqrt
from typing import Optional, List
from contextlib import asynccontextmanager

warnings.filterwarnings("ignore")

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
import joblib


# ─────────────────────────────────────────────────────────────────────────────
# 1. REQUEST / RESPONSE MODELS
# ─────────────────────────────────────────────────────────────────────────────

class RiskRequest(BaseModel):
    lat:            float         = Field(..., ge=-90,  le=90,  example=23.2332)
    lon:            float         = Field(..., ge=-180, le=180, example=77.4272)
    hour:           int           = Field(..., ge=0,    le=23,  example=20)
    month:          int           = Field(6,  ge=1,    le=12,  example=10)
    transport_mode: str           = Field("walking",   example="walking")
    cctv:           Optional[str] = Field(None,        example="No")
    lighting:       Optional[str] = Field(None,        example="Poor")
    internet:       bool          = Field(True)
    battery:        int           = Field(100, ge=0, le=100)
    crime_type:     Optional[str] = Field(None, example="Molestation/Assault")
    is_weekend:     Optional[int] = Field(None, example=0)
    weather:        Optional[str] = Field(None, example="Clear")

    @field_validator("transport_mode")
    @classmethod
    def val_transport(cls, v: str) -> str:
        ok = ["walking", "auto", "bus", "private", "cab", "cycle", "on foot", "car"]
        if v.lower() not in ok:
            raise ValueError(f"transport_mode must be one of {ok}")
        return v.lower()


class SOSRequest(BaseModel):
    lat:                float     = Field(..., example=23.1980)
    lon:                float     = Field(..., example=77.4870)
    hour:               int       = Field(..., ge=0, le=23, example=22)
    month:              int       = Field(6,  ge=1, le=12, example=10)
    trigger_type:       str       = Field("button", example="voice")
    emergency_contacts: List[str] = Field(..., example=["+919876543210"])
    internet:           bool      = Field(True)
    battery:            int       = Field(100, ge=0, le=100)
    audio_recording:    bool      = Field(False)
    video_recording:    bool      = Field(False)

    @field_validator("trigger_type")
    @classmethod
    def val_trigger(cls, v: str) -> str:
        if v.lower() not in ["button", "voice", "shake"]:
            raise ValueError("trigger_type must be button, voice, or shake")
        return v.lower()

    @field_validator("emergency_contacts")
    @classmethod
    def val_contacts(cls, v: List[str]) -> List[str]:
        if not v:
            raise ValueError("At least one emergency contact required")
        return v


class RoutePoint(BaseModel):
    lat: float = Field(..., ge=-90,  le=90)
    lon: float = Field(..., ge=-180, le=180)

class RouteScoreRequest(BaseModel):
    hour: int = Field(..., ge=0, le=23)
    month: int = Field(6, ge=1, le=12)
    is_weekend: int = Field(0, ge=0, le=1)
    crime_type: Optional[str] = Field(None)
    waypoints: List[RoutePoint] = Field(..., min_length=2)


class SafeRouteRequest(BaseModel):
    """Rank caller-supplied route waypoint lists by ML safety score."""
    hour:   int                    = Field(..., ge=0, le=23, example=21)
    month:  int                    = Field(6,  ge=1, le=12)
    routes: List[List[RoutePoint]] = Field(..., min_length=1)


class SafeRouteFinderRequest(BaseModel):
    """
    Provide origin + destination — the engine auto-generates 5 candidate
    routes (direct + 4 directional deviations) and returns them ranked
    safest-first.
    """
    origin_lat:  float = Field(..., ge=-90,  le=90,  example=23.2332)
    origin_lon:  float = Field(..., ge=-180, le=180, example=77.4272)
    dest_lat:    float = Field(..., ge=-90,  le=90,  example=23.1980)
    dest_lon:    float = Field(..., ge=-180, le=180, example=77.4870)
    hour:        int   = Field(..., ge=0, le=23, example=20)
    month:       int   = Field(6,  ge=1, le=12)
    n_waypoints: int   = Field(7,  ge=3, le=20,
                               description="Waypoints per candidate route (3-20)")

    @field_validator("n_waypoints")
    @classmethod
    def val_waypoints(cls, v: int) -> int:
        return max(3, min(20, v))


class CorridorRequest(BaseModel):
    """Risk heat-map grid around a straight path."""
    origin_lat:  float = Field(..., ge=-90,  le=90,  example=23.2332)
    origin_lon:  float = Field(..., ge=-180, le=180, example=77.4272)
    dest_lat:    float = Field(..., ge=-90,  le=90,  example=23.1980)
    dest_lon:    float = Field(..., ge=-180, le=180, example=77.4870)
    hour:        int   = Field(..., ge=0, le=23)
    month:       int   = Field(6,  ge=1, le=12)
    grid_cols:   int   = Field(5,  ge=2, le=10,  description="Lateral grid columns")
    grid_rows:   int   = Field(8,  ge=2, le=20,  description="Along-path grid rows")
    corridor_km: float = Field(0.5, ge=0.1, le=5.0,
                               description="Half-width of corridor in km")


# ─────────────────────────────────────────────────────────────────────────────
# 2. GLOBAL STATE
# ─────────────────────────────────────────────────────────────────────────────

DATASET_PATH = "SHEild_AI_Improved_Dataset.xlsx"
MODEL_PATH   = "models/sheild_risk_model.pkl"

bundle           = None
model            = None
scaler           = None
encoders         = {}
FEATURES         = []
zone_lookup      = {}
hour_map         = {}
zone_feat_lookup = {}

LABEL_MAP  = {1: "MEDIUM", 2: "HIGH", 3: "CRITICAL"}
COLOR_MAP  = {"SAFE": "#2ECC71", "MEDIUM": "#F39C12",
              "HIGH": "#E74C3C", "CRITICAL": "#8B0000"}
EMOJI_MAP  = {"SAFE": "🟢", "MEDIUM": "🟡", "HIGH": "🔴", "CRITICAL": "🚨"}
ACTION_MAP = {
    "SAFE":     "Normal monitoring active. Stay aware of surroundings.",
    "MEDIUM":   "Caution advised. Share live location with a contact.",
    "HIGH":     "High risk detected! Safer route suggested. SOS ready.",
    "CRITICAL": "CRITICAL RISK! SOS auto-triggered. Emergency contacts notified.",
}

SEVERITY_MAP = {
    "Rape": 10, "Gang Rape": 10, "Molestation/Assault": 7,
    "Sexual Harassment": 6, "Stalking": 5, "Kidnapping/Abduction": 8,
    "Abduction of Women": 8, "Cruelty by Husband": 5, "Dowry Death": 9,
    "Dowry Harassment": 4, "Domestic Violence": 6, "Attempt to Murder": 9,
    "Acid Attack": 10, "Cyber Crime/Stalking": 3, "Human Trafficking": 10,
    "POCSO Offense": 10, "Insult to Modesty": 4,
}

# ─────────────────────────────────────────────────────────────
# ADDITIONAL SAFE ROUTE THRESHOLDS (v3.2 extension)
# ─────────────────────────────────────────────────────────────

ROUTE_THRESHOLDS = [
    (25, "Very Safe", "#2ECC71"),
    (40, "Safe", "#27AE60"),
    (55, "Moderate", "#F39C12"),
    (70, "Risky", "#E74C3C"),
    (100, "Avoid", "#8B0000"),
]

def route_label(score: float):
    for threshold, label, color in ROUTE_THRESHOLDS:
        if score <= threshold:
            return label, color
    return "Avoid", "#8B0000"

# ─────────────────────────────────────────────────────────────────────────────
# 3. STARTUP — model + data loading
# ─────────────────────────────────────────────────────────────────────────────

def _safe_float(value, default: float = 0.0) -> float:
    """Convert a value to float, returning default on any failure or NaN."""
    try:
        result = float(value)
        return default if (result != result) else result   # NaN check
    except Exception:
        return default


def load_everything():
    global bundle, model, scaler, encoders, FEATURES
    global zone_lookup, hour_map, zone_feat_lookup

    # ---------- model bundle ----------
    if not os.path.isfile(MODEL_PATH):
        raise FileNotFoundError(
            f"❌  Model file not found: {MODEL_PATH}\n"
            f"    Please place the trained model at that path and restart."
        )

    print("🔄 Loading ML model bundle (v3.1)…")
    bundle           = joblib.load(MODEL_PATH)
    model            = bundle["model"]
    scaler           = bundle["scaler"]
    encoders         = bundle["encoders"]
    FEATURES         = bundle["features"]
    zone_feat_lookup = bundle.get("zone_lookup", {})

    m = bundle.get("metrics", {})
    print(f"   Accuracy      : {m.get('accuracy', 0) * 100:.2f}%")
    print(f"   CV F1         : {m.get('cv_f1_mean', 0):.3f} ± {m.get('cv_f1_std', 0):.4f}")
    print(f"   Training recs : {m.get('training_records', '?'):,}" if isinstance(m.get('training_records'), int) else f"   Training recs : {m.get('training_records', '?')}")
    print(f"   Features      : {m.get('total_features', len(FEATURES))}")

    # ---------- dataset ----------
    if not os.path.isfile(DATASET_PATH):
        print(f"⚠️  Dataset not found: {DATASET_PATH} — zone and time lookups will be empty.")
        return

    print("🔄 Loading zone and time lookups…")
    try:
        df_zones = pd.read_excel(DATASET_PATH,
                                 sheet_name="2_Station_Zone_Profile", header=1)
        for _, row in df_zones.iterrows():
            zid = str(row.get("Zone_ID", "")).strip()
            if zid:
                zone_lookup[zid] = row.to_dict()
    except Exception as exc:
        print(f"⚠️  Could not load zone sheet: {exc}")

    try:
        df_time = pd.read_excel(DATASET_PATH,
                                sheet_name="3_Time_Environment_Factors", header=1)
        for _, row in df_time.iterrows():
            try:
                hr_str = str(row.get("Hour_Range", "")).strip()
                parts  = hr_str.split("-")
                if len(parts) != 2:
                    continue
                s, e = int(parts[0].strip()), int(parts[1].strip())
                for h in range(s, e):
                    hour_map[h % 24] = {
                        "additive":     _safe_float(row.get("Time_Additive_Score"), 0.0),
                        "incident_pct": _safe_float(row.get("Incident_Share_Pct"), 10.0),
                        "time_slot":    str(row.get("Time_Slot", "Unknown")),
                        "alert_level":  str(row.get("Alert_Level", "MEDIUM")),
                        "safety_tip":   str(row.get("Safety_Tip", "")),
                        "footfall":     str(row.get("Footfall", "Medium")),
                    }
            except Exception:
                continue
    except Exception as exc:
        print(f"⚠️  Could not load time sheet: {exc}")

    # Fill any missing hours
    for h in range(24):
        if h not in hour_map:
            hour_map[h] = {
                "additive": 0.0, "incident_pct": 10.0,
                "time_slot": "Unknown", "alert_level": "MEDIUM",
                "safety_tip": "", "footfall": "Medium",
            }

    print(f"   Zones loaded  : {len(zone_lookup)}")
    print("✅ All resources loaded.\n")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        load_everything()
    except FileNotFoundError as exc:
        print(str(exc))
    yield
    print("🛑 SHEild AI engine shutting down.")


# ─────────────────────────────────────────────────────────────────────────────
# 4. FASTAPI APP
# ─────────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="SHEild AI — ML Risk Engine API v3.1",
    description="""
## SHEild AI — Women Safety ML Risk Prediction System, Bhopal

**Model**: Random Forest + Gradient Boosting Ensemble (Soft Voting)  
**Dataset**: 4,856 incidents | 34 stations | 4 years (2020–2023)  
**Accuracy**: 92.39% | **CV F1**: 0.941 ± 0.004 | **38 Features**

### Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/risk` | ML risk score for GPS location |
| POST | `/api/sos` | SOS emergency dispatch payload |
| POST | `/api/safe-route` | Rank user-supplied routes by ML safety |
| POST | `/api/safe-route/find` | **Auto-generate & rank routes from origin→destination** |
| POST | `/api/safe-route/corridor` | Risk heat-map grid around a path |
| GET  | `/api/zone` | Zone risk profile for coordinates |
| GET  | `/api/hotspots` | Danger zones above threshold |
| GET  | `/api/alerts` | Active zone alerts near a location |
| GET  | `/model/info` | Model metrics + feature importances |

**Built by Team Nexus | Department of Computer Science**
""",
    version="3.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────────────────────────────────────
# 5. UTILITIES
# ─────────────────────────────────────────────────────────────────────────────

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    a = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return R * 2 * asin(sqrt(max(0.0, min(1.0, a))))


def find_nearest_zone(lat: float, lon: float) -> dict:
    """Return the nearest zone dict.  Falls back to empty dict if no zones loaded."""
    if not zone_lookup:
        return {"_fallback": True}

    best_id, best_d = None, float("inf")
    for zid, zdata in zone_lookup.items():
        try:
            d = haversine_km(lat, lon,
                             _safe_float(zdata.get("Lat_Center"), lat),
                             _safe_float(zdata.get("Lon_Center"), lon))
            if d < best_d:
                best_d, best_id = d, zid
        except Exception:
            continue

    if best_id is None:
        return {"_fallback": True}

    z = zone_lookup[best_id].copy()
    z["Zone_ID"]             = best_id
    z["distance_to_zone_km"] = round(best_d, 3)
    return z


def encode_safe(key: str, value) -> int:
    try:
        return int(encoders[key].transform([str(value)])[0])
    except Exception:
        return 0


def parse_cctv(val) -> float:
    return {"yes": 1.0, "partial": 0.5, "no": 0.0}.get(
        str(val).lower().strip(), 0.0)


def parse_lighting(val) -> int:
    return {"good": 0, "moderate": 1, "poor": 2, "none": 3, "n/a": 1}.get(
        str(val).lower().strip(), 1)


def parse_isolation(val) -> float:
    return {"very high": 4, "high": 3, "medium": 2, "low": 1, "no": 0}.get(
        str(val).lower().strip(), 1.0)


def parse_slum(val) -> float:
    return {"yes": 1.0, "partial": 0.5, "no": 0.0}.get(
        str(val).lower().strip(), 0.0)


def parse_pop(val) -> float:
    return {"very high": 5, "high": 4, "medium": 3, "low": 2, "very low": 1}.get(
        str(val).lower().strip(), 3.0)


# ─────────────────────────────────────────────────────────────────────────────
# 6. FEATURE VECTOR BUILDER — mirrors training exactly
# ─────────────────────────────────────────────────────────────────────────────

def build_features(req: RiskRequest, zone: dict):
    h   = req.hour
    m   = req.month
    hd  = hour_map.get(h % 24, {
        "additive": 0.0, "incident_pct": 10.0, "time_slot": "Unknown"
    })

    crime_type = req.crime_type or "Molestation/Assault"
    severity   = float(SEVERITY_MAP.get(crime_type, 7.0))

    lighting_val = req.lighting or str(zone.get("Street_Lighting_Pct", "Moderate"))
    light_num    = parse_lighting(lighting_val)
    cctv_yn      = req.cctv or "No"
    cctv_num     = parse_cctv(cctv_yn)

    # Null-safe police distance
    psd_raw = zone.get("Nearest_PS_Dist_km") or zone.get("distance_to_zone_km")
    psd     = _safe_float(psd_raw, 2.0)
    if psd <= 0:
        psd = 2.0

    is_night = int(h >= 21 or h < 6)
    is_eve   = int(18 <= h < 21)
    is_day   = int(10 <= h < 16)
    is_wknd  = req.is_weekend if req.is_weekend is not None else 0

    hour_sin  = np.sin(2 * np.pi * h / 24)
    hour_cos  = np.cos(2 * np.pi * h / 24)
    month_sin = np.sin(2 * np.pi * m / 12)
    month_cos = np.cos(2 * np.pi * m / 12)

    time_add  = _safe_float(hd.get("additive"), 0.0)
    inc_share = _safe_float(hd.get("incident_pct"), 10.0)

    station = str(zone.get("Police_Station", ""))
    zf      = zone_feat_lookup.get(station, {})

    zone_base    = _safe_float(zf.get("zone_base")    or zone.get("Zone_Base_Score"),              25.0)
    zone_risk    = _safe_float(zf.get("zone_risk")    or zone.get("Overall_Risk_Score_Display"),   50.0)
    zone_cctv    = _safe_float(zf.get("zone_cctv")    or zone.get("CCTV_Coverage_Pct"),            20.0)
    zone_ps_dist = _safe_float(zf.get("zone_ps_dist") or zone.get("Nearest_PS_Dist_km"),            2.0)
    if zone_ps_dist <= 0:
        zone_ps_dist = 2.0

    drug_raw  = zf.get("drug_nearby")
    if drug_raw is None:
        drug_raw = 1 if str(zone.get("Drug_Alcohol_Nearby", "no")).lower() == "yes" else 0
    drug_nearby = int(_safe_float(drug_raw, 0.0))

    slum_area    = _safe_float(zf.get("slum_area")    or parse_slum(str(zone.get("Slum_Area",   "no"))),   0.0)
    isolation    = _safe_float(zf.get("isolation")    or parse_isolation(str(zone.get("Isolated_Roads", "low"))), 1.0)
    pop_density  = _safe_float(zf.get("pop_density")  or parse_pop(str(zone.get("Population_Density", "medium"))), 3.0)

    weather_val = req.weather or "Clear"
    loc_ctx     = "Public Street"

    feat = {
        "hour_24":           float(h),
        "crime_severity":    severity,
        "police_dist_km":    psd,
        "cctv_numeric":      cctv_num,
        "lighting_numeric":  light_num,
        "is_night":          is_night,
        "is_evening":        is_eve,
        "is_daytime":        is_day,
        "is_weekend":        is_wknd,
        "hour_sin":          hour_sin,
        "hour_cos":          hour_cos,
        "month_sin":         month_sin,
        "month_cos":         month_cos,
        "time_additive":     time_add,
        "incident_share":    inc_share,
        "zone_base":         zone_base,
        "zone_risk":         zone_risk,
        "zone_cctv":         zone_cctv,
        "zone_ps_dist":      zone_ps_dist,
        "drug_nearby":       drug_nearby,
        "slum_area":         slum_area,
        "isolation":         isolation,
        "pop_density":       pop_density,
        "crime_enc":         encode_safe("crime_type", crime_type),
        "zone_enc":          encode_safe("zone",       str(zone.get("Zone", ""))),
        "area_enc":          encode_safe("area_type",  str(zone.get("Area_Type", ""))),
        "victim_enc":        encode_safe("victim_age", "18-25"),
        "rel_enc":           encode_safe("relation",   "Stranger"),
        "loc_enc":           encode_safe("location",   loc_ctx),
        "weather_enc":       encode_safe("weather",    weather_val),
        "night_isolation":   is_night  * isolation,
        "night_no_cctv":     is_night  * (1 - cctv_num),
        "evening_isolation": is_eve    * isolation,
        "severity_x_night":  severity  * is_night,
        "zone_risk_x_time":  zone_base * time_add,
        "dist_x_isolation":  zone_ps_dist * isolation,
        "weekend_x_night":   is_wknd   * is_night,
        "severity_x_evening":severity  * is_eve,
    }

    vec = np.array([feat.get(f, 0.0) for f in FEATURES], dtype=float).reshape(1, -1)
    return vec, feat


# ─────────────────────────────────────────────────────────────────────────────
# 7. ML PREDICTION
# ─────────────────────────────────────────────────────────────────────────────

def _require_model():
    if bundle is None or model is None:
        raise HTTPException(
            status_code=503,
            detail="ML model is not loaded. Check server startup logs."
        )


def ml_predict(req: RiskRequest) -> dict:
    zone      = find_nearest_zone(req.lat, req.lon)
    X_raw, feat = build_features(req, zone)
    X_scaled  = scaler.transform(X_raw)

    pred    = int(model.predict(X_scaled)[0])
    proba   = model.predict_proba(X_scaled)[0]
    classes = model.classes_

    prob_dict  = {int(c): round(float(p), 4) for c, p in zip(classes, proba)}
    base       = {1: 28, 2: 55, 3: 82}
    risk_score = round(sum(prob_dict.get(c, 0) * base.get(c, 50) for c in [1, 2, 3]), 1)

    if req.battery < 15:
        risk_score = min(100.0, risk_score + 5)
    if not req.internet:
        risk_score = min(100.0, risk_score + 3)
    risk_score = round(max(0.0, min(100.0, risk_score)), 1)

    label = "SAFE" if risk_score <= 25 else LABEL_MAP.get(pred, "HIGH")
    hd    = hour_map.get(req.hour % 24, {})

    alerts = []
    if feat.get("time_additive", 0) >= 10:
        alerts.append(f"⚠️ High-risk time: {hd.get('time_slot', '')}")
    if feat.get("isolation", 0) >= 3:
        alerts.append("⚠️ Highly isolated road or area")
    if feat.get("drug_nearby", 0):
        alerts.append("⚠️ Drug/alcohol spots nearby")
    if feat.get("lighting_numeric", 0) >= 2:
        alerts.append("⚠️ Poor or no street lighting")
    if feat.get("zone_ps_dist", 0) >= 3:
        alerts.append(f"⚠️ Police station {feat['zone_ps_dist']:.1f} km away")
    if req.battery < 30:
        alerts.append(f"🔋 Low battery ({req.battery}%) — share location now")
    if not req.internet:
        alerts.append("📵 No internet — SMS fallback active")
    if str(zone.get("Safe_Route_Priority", "")) == "Avoid":
        alerts.append("🚫 Zone marked 'Avoid' — take alternate route")

    route_advice = {
        "Low Priority":    "Current route appears safe.",
        "Medium Priority": "Stay on main roads and well-lit areas.",
        "High Priority":   "Switch to main road. Avoid lanes.",
        "Avoid":           "🚫 AVOID this zone. Reroute immediately.",
    }.get(str(zone.get("Safe_Route_Priority", "")), "Stay on main roads.")

    return {
        "risk_score":   risk_score,
        "risk_label":   label,
        "risk_color":   COLOR_MAP.get(label, "#F39C12"),
        "emoji":        EMOJI_MAP.get(label, "🟡"),
        "action":       ACTION_MAP.get(label, ""),
        "confidence": {
            "predicted_class": pred,
            "probabilities":   {LABEL_MAP.get(k, str(k)): v for k, v in prob_dict.items()},
            "model_accuracy":  bundle["metrics"].get("accuracy"),
            "cv_f1_mean":      bundle["metrics"].get("cv_f1_mean"),
        },
        "alerts":              alerts,
        "safety_tip":          hd.get("safety_tip", "Trust your instincts."),
        "route_advice":        route_advice,
        "safe_route_priority": zone.get("Safe_Route_Priority", "Unknown"),
        "zone_info": {
            "zone_id":       zone.get("Zone_ID",        "N/A"),
            "zone_name":     zone.get("Police_Station", "Unknown"),
            "area_type":     zone.get("Area_Type",      "Unknown"),
            "risk_category": zone.get("Risk_Category",  "Unknown"),
            "distance_km":   zone.get("distance_to_zone_km", 0),
        },
        "time_info": {
            "hour":          req.hour,
            "month":         req.month,
            "time_slot":     hd.get("time_slot", "Unknown"),
            "time_additive": feat.get("time_additive", 0),
        },
        "sms_fallback_active": not req.internet,
        "sos_auto_trigger":    risk_score > 75,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 8. SAFE-ROUTE GEOMETRY HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def _interpolate_route(lat1: float, lon1: float,
                       lat2: float, lon2: float,
                       n: int,
                       deviation_km: float = 0.0,
                       dev_direction: str = "none") -> List[dict]:
    """
    Generate `n` waypoints along a great-circle approximation between two
    coordinates.  If deviation_km > 0, bow the path laterally by that many km
    at the midpoint (parabolic shape).

    dev_direction: 'north', 'south', 'east', 'west', or 'none'
    """
    lats = np.linspace(lat1, lat2, n)
    lons = np.linspace(lon1, lon2, n)

    if deviation_km > 0 and dev_direction != "none":
        # 1° lat ≈ 111 km  |  1° lon ≈ 111 km × cos(lat)
        avg_lat = (lat1 + lat2) / 2
        lat_per_km = 1.0 / 111.0
        lon_per_km = 1.0 / (111.0 * max(cos(radians(avg_lat)), 0.01))

        direction_vectors = {
            "north": (lat_per_km, 0.0),
            "south": (-lat_per_km, 0.0),
            "east":  (0.0,  lon_per_km),
            "west":  (0.0, -lon_per_km),
        }
        dlat, dlon = direction_vectors.get(dev_direction, (0.0, 0.0))

        for i in range(n):
            t            = i / max(n - 1, 1)
            parabola     = 4.0 * t * (1.0 - t)   # 0 → 1 → 0
            lats[i]     += dlat * deviation_km * parabola
            lons[i]     += dlon * deviation_km * parabola

    return [{"lat": round(float(lats[i]), 6), "lon": round(float(lons[i]), 6)}
            for i in range(n)]


def _score_route(waypoints: List[dict], hour: int, month: int) -> dict:
    """Score a list of {lat, lon} dicts using the ML model."""
    scores = []
    for wp in waypoints:
        try:
            r = RiskRequest(lat=wp["lat"], lon=wp["lon"], hour=hour, month=month)
            scores.append(ml_predict(r)["risk_score"])
        except Exception:
            scores.append(50.0)   # neutral fallback

    avg  = round(float(np.mean(scores)), 1)  if scores else 50.0
    peak = round(float(max(scores)),     1)  if scores else 50.0
    comp = round(avg * 0.6 + peak * 0.4, 1)

    return {
        "average_risk_score":   avg,
        "peak_risk_score":      peak,
        "composite_risk_score": comp,
        "waypoint_scores":      [round(s, 1) for s in scores],
        "safety_label": (
            "✅ Safest"   if comp <= 25 else
            "🟡 Moderate" if comp <= 50 else
            "🔴 Risky"   if comp <= 75 else "🚫 Avoid"
        ),
        "safety_color": (
            "#2ECC71" if comp <= 25 else
            "#F39C12" if comp <= 50 else
            "#E74C3C" if comp <= 75 else "#8B0000"
        ),
    }


# ─────────────────────────────────────────────────────────────────────────────
# 9. ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
async def root():
    m = bundle["metrics"] if bundle else {}
    return {
        "message":  "🛡️ SHEild AI ML Risk Engine v3.1 is running",
        "version":  "3.1.0",
        "model":    "Random Forest + Gradient Boosting Ensemble (Soft Voting)",
        "dataset":  "4,856 incidents | 34 stations | 2020-2023",
        "accuracy": f"{m.get('accuracy', 0) * 100:.2f}%" if m else "model not loaded",
        "cv_f1":    f"{m.get('cv_f1_mean', 0):.3f} ± {m.get('cv_f1_std', 0):.4f}" if m else "model not loaded",
        "docs":     "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    m = bundle["metrics"] if bundle else {}
    return {
        "status":           "ok" if bundle else "degraded",
        "engine":           "SHEild AI ML Risk Engine v3.1",
        "model_loaded":     bundle is not None,
        "accuracy":         m.get("accuracy"),
        "cv_f1_mean":       m.get("cv_f1_mean"),
        "training_records": m.get("training_records"),
        "total_features":   m.get("total_features"),
        "zones_loaded":     len(zone_lookup),
        "hours_mapped":     len(hour_map),
    }


@app.get("/model/info", tags=["Model"])
async def model_info():
    """Model performance metrics, top 10 feature importances, label thresholds."""
    _require_model()
    top = sorted(bundle.get("feature_importance", {}).items(),
                 key=lambda x: x[1], reverse=True)[:10]
    return {
        "model_type":      "VotingClassifier (RandomForest n=400 + GradientBoosting n=250)",
        "dataset_version": "v2 — 4,856 records, 34 stations, 4 years (2020-2023)",
        "metrics":          bundle.get("metrics", {}),
        "top_10_features": [{"feature": f, "importance": round(v, 4)} for f, v in top],
        "label_thresholds": bundle.get("label_thresholds",
                            {"SAFE": "≤25", "MEDIUM": "26-50", "HIGH": "51-75", "CRITICAL": ">75"}),
        "label_map":        bundle.get("label_map", LABEL_MAP),
        "total_features":   len(FEATURES),
    }


# ── Risk ──────────────────────────────────────────────────────────────────────

@app.post("/api/risk", tags=["Risk Engine"])
async def get_risk_score(req: RiskRequest):
    """
    ## ML Real-Time Risk Score

    Ensemble model (92.39% accuracy, CV F1=0.941) predicts risk using 38 features:
    location zone, time slot, CCTV, lighting, crime type, isolation, drug spots,
    police distance, season, weather, and 8 interaction terms.
    """
    _require_model()
    try:
        return {"success": True, "data": ml_predict(req)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ML prediction error: {e}")


# ── SOS ───────────────────────────────────────────────────────────────────────

@app.post("/api/sos", tags=["SOS"])
async def trigger_sos(req: SOSRequest):
    """
    ## SOS Emergency Handler

    Triggered by button, voice ("Help"), or phone shake.
    Runs ML risk at SOS location and returns full dispatch payload.
    """
    _require_model()
    try:
        risk_req = RiskRequest(
            lat=req.lat, lon=req.lon,
            hour=req.hour, month=req.month,
            internet=req.internet, battery=req.battery,
        )
        risk = ml_predict(risk_req)
        maps = f"https://www.google.com/maps?q={req.lat},{req.lon}"
        msg  = (
            f"SOS ALERT — SHEild AI\n"
            f"Location: {maps}\n"
            f"Zone: {risk['zone_info']['zone_name']}\n"
            f"Risk: {risk['risk_label']} ({risk['risk_score']}/100)\n"
            f"Time: {req.hour:02d}:00 | Trigger: {req.trigger_type.upper()}\n"
            f"Police: 100 | Women Helpline: 1090"
        )
        return {
            "success":            True,
            "sos_triggered":      True,
            "trigger_type":       req.trigger_type,
            "location":           {"lat": req.lat, "lon": req.lon},
            "google_maps_link":   maps,
            "risk_info":          risk,
            "emergency_contacts": req.emergency_contacts,
            "message_to_send":    msg,
            "sms_message":        msg[:160],
            "dispatch_mode":      "live_alert" if req.internet else "sms_fallback",
            "audio_recording":    req.audio_recording,
            "video_recording":    req.video_recording,
            "police_helpline":    "100",
            "women_helpline":     "1090",
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SOS error: {e}")


# ── Safe Route — rank supplied routes ─────────────────────────────────────────

@app.post("/api/safe-route", tags=["Safe Route"])
async def safe_route(req: SafeRouteRequest):
    """
    ## ML Safe Route Comparator

    Score every waypoint on every caller-supplied route.
    Composite = avg × 0.6 + peak × 0.4. Routes returned ranked safest first.
    """
    _require_model()
    try:
        scored = []
        for idx, waypoints in enumerate(req.routes):
            wp_dicts = [{"lat": pt.lat, "lon": pt.lon} for pt in waypoints]
            result   = _score_route(wp_dicts, req.hour, req.month)
            result.update({"route_index": idx, "waypoints": len(waypoints)})
            scored.append(result)

        scored.sort(key=lambda x: x["composite_risk_score"])
        for rank, r in enumerate(scored, 1):
            r["rank"] = rank

        return {"success": True, "ranked_routes": scored}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Route scoring error: {e}")


# ── Safe Route — Single Route Score (Navigation Overlay) ───────────────

@app.post("/api/route-score", tags=["Safe Route"])
async def route_score(req: RouteScoreRequest):

    _require_model()

    try:
        scores = []

        for wp in req.waypoints:
            risk_req = RiskRequest(
                lat=wp.lat,
                lon=wp.lon,
                hour=req.hour,
                month=req.month,
                crime_type=req.crime_type,
                is_weekend=req.is_weekend,
            )

            result = ml_predict(risk_req)
            scores.append(result["risk_score"])

        avg_score = round(float(np.mean(scores)), 1)
        peak_score = round(float(max(scores)), 1)
        composite_score = round(avg_score * 0.6 + peak_score * 0.4, 1)

        label, color = route_label(composite_score)

        return {
            "success": True,
            "composite_risk_score": composite_score,
            "average_risk_score": avg_score,
            "peak_risk_score": peak_score,
            "route_label": label,
            "route_color": color,
            "waypoint_scores": scores,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Route scoring error: {e}")
# ── Safe Route — AUTO FINDER ───────────────────────────────────────────────────

@app.post("/api/safe-route/find", tags=["Safe Route"])
async def safe_route_find(req: SafeRouteFinderRequest):
    """
    ## 🗺️ Safe Route Finder (Auto-Generate)

    Give your **origin** and **destination** — the engine generates **5 candidate routes**:

    | Route | Strategy |
    |-------|---------|
    | Direct | Straight line origin → destination |
    | North Bow | Arc deviating north at midpoint |
    | South Bow | Arc deviating south at midpoint |
    | East Bow  | Arc deviating east at midpoint |
    | West Bow  | Arc deviating west at midpoint |

    Each waypoint is scored by the ML model.  
    Routes are returned **ranked safest first** with full per-waypoint scores.

    ### Response extras
    - `recommended_route` — index of the safest route
    - `distance_km` — straight-line origin→destination distance
    - `travel_advice` — human-readable guidance
    - `danger_waypoints` — waypoints with risk > 50 on the best route
    """
    _require_model()
    try:
        n   = req.n_waypoints
        h, m = req.hour, req.month
        o_lat, o_lon = req.origin_lat, req.origin_lon
        d_lat, d_lon = req.dest_lat,   req.dest_lon

        straight_km = haversine_km(o_lat, o_lon, d_lat, d_lon)
        # Deviation = 15 % of trip distance, capped 0.3–2 km
        deviation   = round(max(0.3, min(2.0, straight_km * 0.15)), 3)

        candidates = [
            {"name": "Direct",    "direction": "none",  "deviation_km": 0.0},
            {"name": "North Arc", "direction": "north", "deviation_km": deviation},
            {"name": "South Arc", "direction": "south", "deviation_km": deviation},
            {"name": "East Arc",  "direction": "east",  "deviation_km": deviation},
            {"name": "West Arc",  "direction": "west",  "deviation_km": deviation},
        ]

        scored = []
        for cand in candidates:
            waypoints = _interpolate_route(
                o_lat, o_lon, d_lat, d_lon, n,
                deviation_km=cand["deviation_km"],
                dev_direction=cand["direction"],
            )
            result = _score_route(waypoints, h, m)
            result.update({
                "route_name":   cand["name"],
                "deviation_km": cand["deviation_km"],
                "waypoints":    waypoints,
                "n_waypoints":  n,
            })
            scored.append(result)

        scored.sort(key=lambda x: x["composite_risk_score"])
        for rank, r in enumerate(scored, 1):
            r["rank"] = rank

        best = scored[0]

        # Danger waypoints on best route
        danger_wps = [
            {"waypoint_index": i, **wp, "risk_score": best["waypoint_scores"][i]}
            for i, wp in enumerate(best["waypoints"])
            if best["waypoint_scores"][i] > 50
        ]

        # Travel advice
        best_score = best["composite_risk_score"]
        if best_score <= 25:
            travel_advice = "✅ Route looks safe. Proceed normally."
        elif best_score <= 50:
            travel_advice = "🟡 Moderate risk. Stay on well-lit roads and share your live location."
        elif best_score <= 75:
            travel_advice = "🔴 High risk route. Consider delaying travel or taking transport."
        else:
            travel_advice = "🚨 All routes critically risky. Avoid solo travel. Call 1090 / 100."

        return {
            "success": True,
            "origin":      {"lat": o_lat, "lon": o_lon},
            "destination": {"lat": d_lat, "lon": d_lon},
            "distance_km": round(straight_km, 2),
            "hour":        h,
            "month":       m,
            "recommended_route": {
                "rank":                 1,
                "route_name":           best["route_name"],
                "composite_risk_score": best["composite_risk_score"],
                "safety_label":         best["safety_label"],
                "safety_color":         best["safety_color"],
                "waypoints":            best["waypoints"],
                "waypoint_scores":      best["waypoint_scores"],
                "danger_waypoints":     danger_wps,
            },
            "travel_advice":   travel_advice,
            "all_routes":      scored,
            "deviation_used_km": deviation,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Safe route find error: {e}")


# ── Safe Route — CORRIDOR HEAT MAP ────────────────────────────────────────────

@app.post("/api/safe-route/corridor", tags=["Safe Route"])
async def safe_route_corridor(req: CorridorRequest):
    """
    ## Risk Corridor Heat-Map

    Returns a grid of risk scores around a straight-line path.
    Use this to draw a coloured heat-map overlay on a map UI.

    Grid structure: `grid_rows` steps along the path × `grid_cols` lateral offsets.
    """
    _require_model()
    try:
        n_rows = req.grid_rows
        n_cols = req.grid_cols

        path_lats = np.linspace(req.origin_lat, req.dest_lat, n_rows)
        path_lons = np.linspace(req.origin_lon, req.dest_lon, n_rows)

        avg_lat    = (req.origin_lat + req.dest_lat) / 2
        lat_per_km = 1.0 / 111.0
        lon_per_km = 1.0 / (111.0 * max(cos(radians(avg_lat)), 0.01))

        # Perpendicular offsets (symmetric around centre line)
        half = req.corridor_km
        offsets_km = np.linspace(-half, half, n_cols)

        # Perpendicular direction vector (unit)
        dlat = req.dest_lat - req.origin_lat
        dlon = req.dest_lon - req.origin_lon
        length = sqrt(dlat ** 2 + dlon ** 2) or 1.0
        perp_lat = (-dlon / length) * lat_per_km
        perp_lon = ( dlat / length) * lon_per_km

        grid = []
        for row_i in range(n_rows):
            row = []
            for col_i, off_km in enumerate(offsets_km):
                pt_lat = path_lats[row_i] + perp_lat * off_km
                pt_lon = path_lons[row_i] + perp_lon * off_km
                try:
                    r = RiskRequest(lat=float(pt_lat), lon=float(pt_lon),
                                    hour=req.hour, month=req.month)
                    score = ml_predict(r)["risk_score"]
                except Exception:
                    score = 50.0
                row.append({
                    "row": row_i, "col": col_i,
                    "lat": round(float(pt_lat), 6),
                    "lon": round(float(pt_lon), 6),
                    "offset_km": round(float(off_km), 3),
                    "risk_score": round(score, 1),
                    "color": (
                        "#2ECC71" if score <= 25 else
                        "#F39C12" if score <= 50 else
                        "#E74C3C" if score <= 75 else "#8B0000"
                    ),
                })
            grid.append(row)

        return {
            "success":      True,
            "grid_rows":    n_rows,
            "grid_cols":    n_cols,
            "corridor_km":  req.corridor_km,
            "hour":         req.hour,
            "month":        req.month,
            "grid":         grid,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Corridor error: {e}")


# ── Zone Info ─────────────────────────────────────────────────────────────────

@app.get("/api/zone", tags=["Zone Info"])
async def get_zone(
    lat: float = Query(..., ge=-90,  le=90,  example=23.2332),
    lon: float = Query(..., ge=-180, le=180, example=77.4272),
):
    """Zone risk profile for given GPS coordinates."""
    _require_model()
    try:
        return {"success": True, "zone": find_nearest_zone(lat, lon)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/hotspots", tags=["Zone Info"])
async def hotspots(
    min_risk: int = Query(56, description="Minimum Overall_Risk_Score", example=56),
):
    """
    Zones above risk threshold — use to draw danger polygon overlays
    on Google Maps in the React Native app.
    """
    _require_model()
    try:
        spots = []
        for zid, z in zone_lookup.items():
            score = _safe_float(z.get("Overall_Risk_Score_Display"), 0.0)
            if score >= min_risk:
                spots.append({
                    "zone_id":        zid,
                    "police_station": z.get("Police_Station"),
                    "area_type":      z.get("Area_Type"),
                    "lat":            z.get("Lat_Center"),
                    "lon":            z.get("Lon_Center"),
                    "risk_score":     score,
                    "risk_category":  z.get("Risk_Category"),
                    "safe_route":     z.get("Safe_Route_Priority"),
                })
        spots.sort(key=lambda x: x["risk_score"], reverse=True)
        return {"success": True, "count": len(spots), "hotspots": spots}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/alerts", tags=["Zone Info"])
async def get_alerts(
    lat:        float = Query(..., ge=-90,  le=90,  example=23.2332),
    lon:        float = Query(..., ge=-180, le=180, example=77.4272),
    radius_km:  float = Query(3.0, ge=0.1, le=20.0,
                              description="Search radius in km"),
    hour:       int   = Query(20,  ge=0,  le=23),
):
    """
    ## Active Zone Alerts

    Returns all zones within `radius_km` of the given coordinates
    that have risk_category HIGH or CRITICAL, along with the
    current time-based alert level.
    """
    _require_model()
    try:
        nearby = []
        hd     = hour_map.get(hour % 24, {})

        for zid, z in zone_lookup.items():
            z_lat = _safe_float(z.get("Lat_Center"), lat)
            z_lon = _safe_float(z.get("Lon_Center"), lon)
            dist  = haversine_km(lat, lon, z_lat, z_lon)
            if dist > radius_km:
                continue

            cat   = str(z.get("Risk_Category", "")).upper()
            score = _safe_float(z.get("Overall_Risk_Score_Display"), 0.0)
            nearby.append({
                "zone_id":          zid,
                "police_station":   z.get("Police_Station"),
                "distance_km":      round(dist, 2),
                "risk_score":       score,
                "risk_category":    cat,
                "safe_route":       z.get("Safe_Route_Priority"),
                "time_alert_level": hd.get("alert_level", "MEDIUM"),
                "time_slot":        hd.get("time_slot",   "Unknown"),
                "safety_tip":       hd.get("safety_tip",  ""),
                "is_hotspot":       cat in ("HIGH", "CRITICAL"),
            })

        nearby.sort(key=lambda x: x["risk_score"], reverse=True)
        hotspot_count = sum(1 for z in nearby if z["is_hotspot"])

        return {
            "success":        True,
            "radius_km":      radius_km,
            "zones_found":    len(nearby),
            "hotspot_count":  hotspot_count,
            "time_alert":     hd.get("alert_level", "MEDIUM"),
            "time_slot":      hd.get("time_slot",   "Unknown"),
            "safety_tip":     hd.get("safety_tip",  "Trust your instincts."),
            "zones":          nearby,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
