"""
employee_score.py
=================
Job Seeker / Employee Trust Score
For Rozgar Sathi | Team Sentinel

Scoring Model (Total: 100 points)
──────────────────────────────────
 40 pts — Identity Verified (Aadhar / e-KYC)
 20 pts — Average Rating from Employers (0-5 stars → scaled to 20)
 20 pts — Past Jobs Completed Successfully (capped at 20 pts)
 10 pts — Profile Completeness (has skills, location, phone)
 10 pts — Platform Activity / Account Age (capped at 10 pts)
 −15 pts — Per verified complaint or no-show
──────────────────────────────────
"""

def calculate_employee_score(data: dict) -> dict:
    """
    Calculate employee / job seeker trust score.
    """
    # ── Outputs ───────────────────────────────────────────────────────────
    is_verified       = bool(data.get("isVerified", False))
    avg_rating        = float(max(0, min(5, data.get("avgRating", 0))))
    jobs_completed    = int(max(0, data.get("jobsCompleted", 0)))
    profile_score_pct = int(max(0, min(100, data.get("profileCompleteness", 0))))
    account_age_days  = int(max(0, data.get("accountAgeDays", 0)))
    complaints        = int(max(0, data.get("complaints", 0)))

    # ── Scores ────────────────────────────────────────────────────────────
    score_verified = 40 if is_verified else 0
    score_rating   = round(avg_rating * 4, 1)                  # 0–20 pts
    score_jobs     = min(jobs_completed * 2, 20)               # 0–20 pts (10 jobs = max)
    score_profile  = round(profile_score_pct / 10)             # 0–10 pts
    score_age      = min(account_age_days // 30, 10)           # 0–10 pts (1 pt per month)
    score_penalty  = -(complaints * 15)                        # -15 per complaint/no-show

    raw_score = score_verified + score_rating + score_jobs + score_profile + score_age + score_penalty
    score = max(0, min(100, int(raw_score)))

    # ── Labels ────────────────────────────────────────────────────────────
    if score >= 80:
        label, label_hi, color, badge = "Top Rated Worker", "उत्कृष्ट कामगार", "green", "🌟"
    elif score >= 60:
        label, label_hi, color, badge = "Reliable Worker", "विश्वसनीय कामगार", "blue", "✅"
    elif score >= 40:
        label, label_hi, color, badge = "Good Worker", "अच्छा कामगार", "yellow", "👍"
    else:
        label, label_hi, color, badge = "New Worker / Low Rating", "नया कामगार", "gray", "🆕"

    # ── Suggestions ────────────────────────────────────────────────────────
    improvements = []
    if not is_verified:
        improvements.append("Verify your identity with Aadhar to get a Verified Badge (+40 pts)")
    if profile_score_pct < 100:
        improvements.append("Complete your profile details (photo, address, skills) to get more offers")
    if avg_rating > 0 and avg_rating < 4.0:
        improvements.append("Ask future employers to leave a good rating after you complete the job")

    return {
        "score": score,
        "label": label,
        "label_hi": label_hi,
        "color": color,
        "badge_icon": badge,
        "breakdown": {
            "verification": {"score": score_verified, "max": 40},
            "rating":       {"score": score_rating, "max": 20},
            "experience":   {"score": score_jobs, "max": 20},
            "profile":      {"score": score_profile, "max": 10},
            "account_age":  {"score": score_age, "max": 10},
            "penalty":      {"score": score_penalty, "max": 0}
        },
        "improvements": improvements
    }
