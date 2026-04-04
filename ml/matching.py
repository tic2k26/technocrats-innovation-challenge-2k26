import math

def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance in kilometers between two points 
    on the earth (specified in decimal degrees) using pure Python.
    """
    # Convert decimal degrees to radians 
    lon1, lat1, lon2, lat2 = map(math.radians, [lon1, lat1, lon2, lat2])

    # Haversine formula 
    dlon = lon2 - lon1 
    dlat = lat2 - lat1 
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a)) 
    r = 6371 # Radius of earth in kilometers
    return c * r

def calculate_match(user_skills: list, job_skills: list, user_lat: float, user_lng: float, job_lat: float, job_lng: float) -> dict:
    """
    Calculate how well a job matches a specific user based on skills and location.
    
    Returns:
        dict: {'matchScore': int (0-100), 'reason': str}
    """
    # 1. Skill Score (Max 60 points)
    # Convert skills to lowercase for case-insensitive matching
    u_skills = {s.lower().strip() for s in user_skills}
    j_skills = {s.lower().strip() for s in job_skills}
    
    skill_overlap = len(u_skills & j_skills)
    skill_score = (skill_overlap / max(len(j_skills), 1)) * 60
    
    # 2. Distance Score (Max 40 points)
    distance_km = haversine(user_lat, user_lng, job_lat, job_lng)
    
    # Within 5km -> good score. Score drops to 0 at 20km (20 * 2 = 40)
    distance_score = max(0, 40 - (distance_km * 2))
    
    # 3. Total Score
    total_score = int(round(skill_score + distance_score))
    
    # 4. Reason String
    if total_score >= 80:
        fit = "Excellent fit!"
    elif total_score >= 50:
        fit = "Good fit!"
    elif total_score >= 30:
        fit = "Fair fit."
    else:
        fit = "Low match."
        
    reason = f"Skills matched: {skill_overlap}/{max(len(j_skills), 1)}. Distance: {distance_km:.1f} km. {fit}"
    
    return {
        "matchScore": total_score,
        "reason": reason,
        "details": {
            "skill_score": round(skill_score, 1),
            "distance_score": round(distance_score, 1),
            "distance_km": round(distance_km, 1)
        }
    }
