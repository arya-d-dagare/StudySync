
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import requests
from collections import Counter

app = FastAPI(title="StudySync Python Progress Analytics")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://localhost:4200"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/")
def home():
    return {"message": "Python analytics service is running"}

@app.get("/analytics/progress")
def progress():
    try:
        response = requests.get("http://localhost:5000/api/tasks", timeout=5)
        response.raise_for_status()
        tasks = response.json()
    except Exception as exc:
        return {"error": f"Could not read tasks from Node API: {exc}"}
    total = len(tasks)
    completed = [t for t in tasks if t.get("status") == "Completed"]
    pending = sum(t.get("status") == "Pending" for t in tasks)
    active = sum(t.get("status") == "In Progress" for t in tasks)
    hours = sum(float(t.get("estimatedHours", 0) or 0) for t in tasks)
    done_hours = sum(float(t.get("estimatedHours", 0) or 0) for t in completed)
    subjects = Counter((t.get("subject") or {}).get("name", "Unassigned") for t in tasks)
    return {"totalTasks": total, "completed": len(completed), "pending": pending, "inProgress": active,
            "completionPercentage": round(len(completed) / total * 100, 1) if total else 0,
            "plannedHours": round(hours, 1), "completedHours": round(done_hours, 1),
            "tasksBySubject": dict(subjects)}
