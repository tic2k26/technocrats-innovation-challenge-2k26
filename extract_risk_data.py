import pandas as pd
import json

DATASET_PATH = "ML model/SHEild_AI_Improved_Dataset.xlsx"

def extract_data():
    # 1. Zones
    df_zones = pd.read_excel(DATASET_PATH, sheet_name="2_Station_Zone_Profile", header=1)
    zones = []
    for _, row in df_zones.iterrows():
        try:
            # Map columns accurately
            zone = {
                "name": str(row.get("Police_Station", "Unknown")).strip(),
                "lat": float(row.get("Lat_Center", 0)),
                "lon": float(row.get("Lon_Center", 0)),
                "base_score": float(row.get("Overall_Risk_Score_Display", 50))
            }
            if zone["lat"] != 0 and zone["lon"] != 0:
                zones.append(zone)
        except:
            continue

    # 2. Hours
    df_time = pd.read_excel(DATASET_PATH, sheet_name="3_Time_Environment_Factors", header=1)
    hours = {}
    for _, row in df_time.iterrows():
        try:
            hr_str = str(row.get("Hour_Range", "")).strip()
            parts = hr_str.split("-")
            if len(parts) == 2:
                s, e = int(parts[0]), int(parts[1])
                score = float(row.get("Time_Additive_Score", 0))
                for h in range(s, e):
                    hours[h % 24] = score
        except:
            continue

    # Default to 0 if hour not found
    for h in range(24):
        if h not in hours:
            hours[h] = 0.0

    result = {
        "zones": zones,
        "hour_multipliers": hours
    }

    with open("risk_data.json", "w") as f:
        json.dump(result, f, indent=2)
    
    print(f"Extracted {len(zones)} zones and {len(hours)} hour entries to risk_data.json.")

if __name__ == "__main__":
    extract_data()
