DAMAGE_CATEGORIES = {
    "D00": "Longitudinal Crack",
    "D10": "Transverse Crack",
    "D20": "Alligator Crack",
    "D40": "Pothole",
    "OTHER": "Other / Not sure",
}

# Starting severity (0-100) per category. These are configurable demonstration
# values, NOT engineering measurements.
CATEGORY_BASE_SEVERITY = {"D40": 85.0, "D20": 70.0, "D10": 45.0, "D00": 35.0, "OTHER": 40.0}

VERIFICATION_STATUSES = ("pending", "verified", "rejected")
MAINTENANCE_STATUSES = ("unassigned", "assigned", "in_progress", "resolved")
PRIORITY_LEVELS = ("Critical", "High", "Medium", "Low")

# Architecture hook for Feature 8. These are NOT detected by the AI.
# They can later be added as manual categories once data and models exist.
FUTURE_ACCESSIBILITY_CATEGORIES = {
    "SIDEWALK_BLOCKED": "Blocked sidewalk",
    "RAMP_MISSING": "Missing accessibility ramp",
    "WATERLOGGED_PATH": "Waterlogged pedestrian path",
}

DISCLAIMER = (
    "RaastaAI is a decision-support tool. Scores are configurable "
    "maintenance-prioritisation values, not validated accident probabilities, "
    "and do not replace professional road inspection."
)
