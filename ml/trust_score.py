"""
trust_score.py
==============
Employer Trust Score — Weighted Scoring Model (Rule-Based ML)
For Rozgar Sathi | Team Sentinel

Scoring Model (Total: 100 points)
──────────────────────────────────
 40 pts — Verified status (boolean, verified by admin)
 20 pts — Average rating (0–5 stars → scaled to 0–20 pts)
 20 pts — Hiring record (total hired → capped at 20 pts)
 10 pts — Account age (1 pt per 30 days → capped at 10 pts)
 10 pts — Job posting activity (1 pt per job → capped at 10 pts)
 −15 pts — Per verified complaint
──────────────────────────────────
Labelled: Highly Trusted / Trusted / Moderate / New/Low Trust

Developer: Himanshu Rajak — Team Sentinel
"""


def calculate_trust_score(data: dict) -> dict:
    """
    Calculate employer trust score based on 6 weighted features.

    Args:
        data (dict): {
            isVerified (bool),
            avgRating (float 0–5),
            totalJobsPosted (int),
            totalHired (int),
            complaints (int),
            accountAgeDays (int)
        }

    Returns:
        dict: Detailed score breakdown + label + improvement suggestions
    """

    # ── Extract inputs with safe defaults ─────────────────────────
    is_verified      = bool(data.get("isVerified", False))
    avg_rating       = float(max(0, min(5, data.get("avgRating", 0))))
    total_jobs       = int(max(0, data.get("totalJobsPosted", 0)))
    total_hired      = int(max(0, data.get("totalHired", 0)))
    complaints       = int(max(0, data.get("complaints", 0)))
    account_age_days = int(max(0, data.get("accountAgeDays", 0)))

    # ── Calculate individual component scores ─────────────────────
    score_verified     = 40 if is_verified else 0
    score_rating       = round(avg_rating * 4, 2)               # 0–20 pts
    score_hired        = min(total_hired * 2, 20)               # 0–20 pts
    score_account_age  = round(min(account_age_days / 30, 10))  # 0–10 pts
    score_jobs         = min(total_jobs, 10)                    # 0–10 pts
    score_complaints   = -(complaints * 15)                     # −15 per complaint

    # ── Total score (capped 0–100) ─────────────────────────────────
    raw_score = (
        score_verified
        + score_rating
        + score_hired
        + score_account_age
        + score_jobs
        + score_complaints
    )
    score = max(0, min(100, round(raw_score)))

    # ── Label ──────────────────────────────────────────────────────
    if score >= 80:
        label = "Highly Trusted"
        label_hi = "अत्यधिक विश्वसनीय"
        color = "green"
        badge_icon = "✅"
    elif score >= 60:
        label = "Trusted"
        label_hi = "विश्वसनीय"
        color = "blue"
        badge_icon = "🔵"
    elif score >= 40:
        label = "Moderate"
        label_hi = "सामान्य"
        color = "yellow"
        badge_icon = "🟡"
    else:
        label = "New / Low Trust"
        label_hi = "नया / कम विश्वसनीय"
        color = "red"
        badge_icon = "🔴"

    # ── Confidence level (based on data completeness) ─────────────
    data_points_available = sum([
        is_verified or not is_verified,     # always present
        avg_rating > 0,
        total_hired > 0,
        total_jobs > 0,
        account_age_days > 0,
    ])
    confidence = round((data_points_available / 5) * 100)

    # ── Improvement hints ──────────────────────────────────────────
    improvements = []
    if not is_verified:
        improvements.append({
            "action": "Get verified by Rozgar Sathi admin",
            "points_gain": 40,
            "priority": "HIGH",
        })
    if avg_rating < 4.0:
        improvements.append({
            "action": "Improve employer rating (current: {:.1f}/5)".format(avg_rating),
            "points_gain": round((4.0 - avg_rating) * 4),
            "priority": "MEDIUM",
        })
    if complaints > 0:
        improvements.append({
            "action": f"Resolve {complaints} complaint(s) to recover {complaints * 15} pts",
            "points_gain": complaints * 15,
            "priority": "HIGH",
        })
    if score_hired < 20:
        improvements.append({
            "action": "Hire more workers through the platform",
            "points_gain": 20 - score_hired,
            "priority": "LOW",
        })

    # ── Hiring efficiency rate ────────────────────────────────────
    hire_rate = (
        round((total_hired / total_jobs) * 100)
        if total_jobs > 0
        else None
    )

    # ── Return comprehensive result ────────────────────────────────
    return {
        # Core output
        "score": score,
        "label": label,
        "label_hi": label_hi,
        "color": color,
        "badge_icon": badge_icon,

        # Score breakdown (for display in employer profile)
        "breakdown": {
            "verification":  {"score": score_verified,    "max": 40, "label": "Verified Status"},
            "rating":        {"score": score_rating,      "max": 20, "label": "Avg Rating"},
            "hiring_record": {"score": score_hired,       "max": 20, "label": "Hiring Record"},
            "account_age":   {"score": score_account_age, "max": 10, "label": "Account Age"},
            "job_activity":  {"score": score_jobs,        "max": 10, "label": "Job Activity"},
            "complaints":    {"score": score_complaints,  "max": 0,  "label": "Complaints Penalty"},
        },

        # Metadata
        "confidence_percent": confidence,
        "hire_rate_percent": hire_rate,
        "improvements": improvements,

        # Raw input echo (useful for debugging)
        "input_summary": {
            "isVerified": is_verified,
            "avgRating": avg_rating,
            "totalJobsPosted": total_jobs,
            "totalHired": total_hired,
            "complaints": complaints,
            "accountAgeDays": account_age_days,
        },
    }


def batch_score(employers: list[dict]) -> list[dict]:
    """
    Calculate trust scores for a list of employers.
    Used by background scheduler to update all scores.

    Args:
        employers: List of employer data dicts, each may include '_id' or 'id'

    Returns:
        List of dicts with 'id' and full score result
    """
    results = []
    for employer in employers:
        employer_id = employer.get("_id") or employer.get("id", "unknown")
        score_result = calculate_trust_score(employer)
        results.append({
            "id": str(employer_id),
            "result": score_result,
        })
    return results
