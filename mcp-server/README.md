
# StudySync MCP server

Tools exposed:
- `list_study_tasks(status="")`
- `create_study_task(title, subject_id, due_date, estimated_hours=1, priority="Medium")`

Start Node backend first. Then create a Python virtual environment, install requirements and run `python server.py`.
The server uses stdio transport. Configure it in an MCP-compatible client using the absolute path to this folder's Python interpreter and `server.py`. `subject_id` must be an existing Subject `_id` from `GET http://localhost:5000/api/subjects`.
