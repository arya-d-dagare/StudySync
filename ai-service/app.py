
import os
from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="StudySync AI Schedule Generator")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://localhost:4200"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class ScheduleRequest(BaseModel):
    subjects: list[str] = Field(default_factory=list)
    tasks: list[dict] = Field(default_factory=list)
    availableHours: float = 2
    days: int = 3

def local_plan(data):
    if not data.tasks:
        return "Add study tasks first, then generate your plan."
    ordered = sorted(data.tasks, key=lambda t: ({"High": 0, "Medium": 1, "Low": 2}.get(t.get("priority"), 1),
                                                 str(t.get("dueDate", "9999"))))
    limit = max(1, float(data.availableHours))
    day, used, lines = 1, 0.0, ["Suggested study plan:"]
    for task in ordered:
        duration = float(task.get("estimatedHours", 1) or 1)
        if used + duration > limit and used > 0:
            day, used = day + 1, 0.0
        lines.append(f"Day {day}: {task.get('title', 'Study task')} — {duration:g} hour(s), {task.get('priority', 'Medium')} priority")
        used += duration
    return "\n".join(lines)

@app.get("/")
def home():
    return {"message": "AI service ready", "liveAI": bool(os.getenv("GROQ_API_KEY"))}

@app.post("/schedule")
def schedule(data: ScheduleRequest):
    key = os.getenv("GROQ_API_KEY")
    if key:
        try:
            from langchain_groq import ChatGroq
            from langchain_core.messages import HumanMessage, SystemMessage
            llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.2, api_key=key)
            prompt = (f"Create a realistic {data.days}-day study plan. Available hours/day: {data.availableHours}. "
                      f"Subjects: {data.subjects}. Tasks: {data.tasks}. Prioritize high priority and earlier deadlines. "
                      "Include short breaks. Do not invent deadlines.")
            result = llm.invoke([SystemMessage(content="You are a concise and practical study planner."),
                                 HumanMessage(content=prompt)])
            return {"schedule": result.content, "mode": "LangChain + Groq"}
        except Exception as exc:
            return {"schedule": local_plan(data), "mode": "Local fallback", "warning": str(exc)}
    return {"schedule": local_plan(data), "mode": "Local fallback (set GROQ_API_KEY to enable live LangChain)"}
