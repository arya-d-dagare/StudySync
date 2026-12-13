
import httpx
from mcp.server.fastmcp import FastMCP

API = "http://localhost:5000"
mcp = FastMCP("StudySync")

@mcp.tool()
async def list_study_tasks(status: str = "") -> str:
    # Lists tasks from the StudySync Express API, optionally filtered by status.
    params = {"status": status} if status else {}
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{API}/api/tasks", params=params, timeout=10)
        response.raise_for_status()
        tasks = response.json()
    if not tasks:
        return "No study tasks found."
    return "\n".join(f"- {t['title']} | {(t.get('subject') or {}).get('name', 'No subject')} | "
                      f"{t.get('status')} | due {str(t.get('dueDate', ''))[:10]}" for t in tasks)

@mcp.tool()
async def create_study_task(title: str, subject_id: str, due_date: str,
                            estimated_hours: float = 1, priority: str = "Medium") -> str:
    # Creates a task. subject_id must be an existing MongoDB subject ID; due_date is YYYY-MM-DD.
    payload = {"title": title, "subject": subject_id, "dueDate": due_date,
               "estimatedHours": estimated_hours, "priority": priority, "status": "Pending"}
    async with httpx.AsyncClient() as client:
        response = await client.post(f"{API}/api/tasks", json=payload, timeout=10)
        if response.is_error:
            return f"Could not create task: {response.text}"
        task = response.json()
    return f"Created task '{task['title']}' with ID {task['_id']}."

if __name__ == "__main__":
    mcp.run()
