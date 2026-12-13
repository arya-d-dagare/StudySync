
import React, { useEffect, useState } from "react";

const API = "http://localhost:5000/api";
const PY = "http://localhost:8000";
const AI = "http://localhost:8001";

export default function App() {
  // Authentication
  const [token, setToken] = useState(
    () => localStorage.getItem("studysync_token") || ""
  );

  const [user, setUser] = useState(
    () => JSON.parse(localStorage.getItem("studysync_user") || "null")
  );

  const [authMode, setAuthMode] = useState("login");

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  // Dashboard
  const [subjects, S] = useState([]);
  const [tasks, T] = useState([]);
  const [notice, N] = useState("");
  const [stats, A] = useState(null);
  const [plan, P] = useState("");
  const [mode, M] = useState("");

  const [subjectName, SN] = useState("");
  const [hours, H] = useState(2);

  const [form, F] = useState({
    title: "",
    subject: "",
    dueDate: "",
    estimatedHours: 1,
    priority: "Medium"
  });

  // Common API request function
  async function get(url, opts = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers
    };

    const r = await fetch(url, {
      ...opts,
      headers
    });

    const d = await r.json();

    if (!r.ok) {
      if (r.status === 401 && token) {
        logout();
      }

      throw Error(d.message || d.error || "Request failed");
    }

    return d;
  }

  // Register and login
  async function handleAuth(e) {
    e.preventDefault();

    try {
      const endpoint =
        authMode === "login" ? "/auth/login" : "/auth/register";

      const response = await fetch(API + endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(authForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw Error(data.message || "Authentication failed");
      }

      if (authMode === "register") {
        N("Registration successful! Please log in.");
        setAuthMode("login");

        setAuthForm({
          name: "",
          email: authForm.email,
          password: ""
        });

        return;
      }

      localStorage.setItem("studysync_token", data.token);
      localStorage.setItem("studysync_user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);

      N("Welcome to StudySync!");

    } catch (error) {
      N(error.message);
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem("studysync_token");
    localStorage.removeItem("studysync_user");

    setToken("");
    setUser(null);

    S([]);
    T([]);
    A(null);
    P("");

    N("You have logged out successfully.");
  }

  // Load subjects and tasks
  async function load() {
    try {
      const [s, t] = await Promise.all([
        get(API + "/subjects"),
        get(API + "/tasks")
      ]);

      S(s);
      T(t);

      if (!form.subject && s.length) {
        F(x => ({ ...x, subject: s[0]._id }));
      }

    } catch (error) {
      N("Backend: " + error.message);
    }
  }

  useEffect(() => {
    if (token) {
      load();
    }
  }, [token]);

  // Add subject
  async function addSubject(e) {
    e.preventDefault();

    try {
      await get(API + "/subjects", {
        method: "POST",
        body: JSON.stringify({ name: subjectName })
      });

      SN("");
      N("Subject added successfully");
      load();

    } catch (error) {
      N(error.message);
    }
  }

  // Add task
  async function addTask(e) {
    e.preventDefault();

    try {
      await get(API + "/tasks", {
        method: "POST",
        body: JSON.stringify(form)
      });

      F(x => ({ ...x, title: "" }));
      N("Task created successfully");
      load();

    } catch (error) {
      N(error.message);
    }
  }

  // Update task
  async function update(id, status) {
    try {
      await get(API + "/tasks/" + id, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });

      load();

    } catch (error) {
      N(error.message);
    }
  }

  // Delete task
  async function remove(id) {
    if (!confirm("Delete this task?")) return;

    try {
      await get(API + "/tasks/" + id, {
        method: "DELETE"
      });

      N("Task deleted");
      load();

    } catch (error) {
      N(error.message);
    }
  }

  // Python analytics
  async function analytics() {
    try {
      A(await get(PY + "/analytics/progress"));
    } catch (error) {
      N("Python analytics: " + error.message);
    }
  }

  // LangChain study schedule
  async function generate() {
    try {
      const d = await get(AI + "/schedule", {
        method: "POST",
        body: JSON.stringify({
          subjects: subjects.map(s => s.name),
          tasks: tasks.map(t => ({
            ...t,
            subject: t.subject?.name
          })),
          availableHours: Number(hours),
          days: 3
        })
      });

      P(d.schedule);
      M(d.mode);

    } catch (error) {
      N("AI service: " + error.message);
    }
  }

  // Show login/register screen if not authenticated
  if (!token) {
    return (
      <div className="wrap">
        <main style={{
          maxWidth: "430px",
          margin: "70px auto",
          padding: "25px"
        }}>
          <section className="panel">
            <h1 style={{ textAlign: "center" }}>StudySync</h1>

            <p style={{ textAlign: "center" }}>
              AI STUDY PLANNER
            </p>

            <h2 style={{ textAlign: "center" }}>
              {authMode === "login"
                ? "Welcome Back!"
                : "Create Your Account"}
            </h2>

            <form className="fields" onSubmit={handleAuth}>

              {authMode === "register" && (
                <label>
                  Full Name
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={authForm.name}
                    onChange={e =>
                      setAuthForm({
                        ...authForm,
                        name: e.target.value
                      })
                    }
                    required
                  />
                </label>
              )}

              <label>
                Email Address
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={authForm.email}
                  onChange={e =>
                    setAuthForm({
                      ...authForm,
                      email: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  minLength="6"
                  value={authForm.password}
                  onChange={e =>
                    setAuthForm({
                      ...authForm,
                      password: e.target.value
                    })
                  }
                  required
                />
              </label>

              <button type="submit">
                {authMode === "login" ? "Login" : "Register"}
              </button>

            </form>

            <p style={{ textAlign: "center", marginTop: "20px" }}>
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}
            </p>

            <button
              className="light"
              style={{ width: "100%" }}
              onClick={() => {
                setAuthMode(
                  authMode === "login" ? "register" : "login"
                );
                N("");
              }}
            >
              {authMode === "login"
                ? "Create Account"
                : "Back to Login"}
            </button>

            {notice && (
              <p className="notice">{notice}</p>
            )}

          </section>
        </main>
      </div>
    );
  }

  // Main StudySync dashboard
  return (
    <div className="wrap">

      <header>
        <b>StudySync</b>
        <span>AI STUDY PLANNER</span>

        <span>
          Welcome, {user?.name || "Student"}
        </span>

        <button onClick={logout}>
          Logout
        </button>

        <a href="http://localhost:4200">
          Admin dashboard ↗
        </a>
      </header>

      <main>

        <section className="hero">
          <small>YOUR STUDY WORKSPACE</small>
          <h1>Make every study hour count.</h1>
          <p>
            Organize subjects, manage deadlines and build a realistic study plan.
          </p>
        </section>

        {notice && (
          <div className="notice">
            {notice}
            <button onClick={() => N("")}>×</button>
          </div>
        )}

        <div className="stats">
          <div>
            <small>Total tasks</small>
            <b>{tasks.length}</b>
          </div>

          <div>
            <small>Completed</small>
            <b>{tasks.filter(t => t.status === "Completed").length}</b>
          </div>

          <div>
            <small>Open tasks</small>
            <b>{tasks.filter(t => t.status !== "Completed").length}</b>
          </div>

          <div>
            <small>Subjects</small>
            <b>{subjects.length}</b>
          </div>
        </div>

        <div className="cols">

          <section className="panel">

            <small className="eyebrow">ORGANIZE</small>
            <h2>Add a subject</h2>

            <form className="inline" onSubmit={addSubject}>
              <input
                placeholder="e.g. Data Structures"
                value={subjectName}
                onChange={e => SN(e.target.value)}
                required
              />

              <button>Add</button>
            </form>

            <div className="chips">
              {subjects.map(s => (
                <span key={s._id}>{s.name}</span>
              ))}
            </div>

            <hr />

            <small className="eyebrow">PLAN YOUR WORK</small>
            <h2>Create study task</h2>

            <form className="fields" onSubmit={addTask}>

              <label>
                Task title
                <input
                  placeholder="Revise binary trees"
                  value={form.title}
                  onChange={e =>
                    F({ ...form, title: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Subject
                <select
                  value={form.subject}
                  onChange={e =>
                    F({ ...form, subject: e.target.value })
                  }
                  required
                >
                  <option value="">Choose subject</option>

                  {subjects.map(s => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="tw">
                <label>
                  Deadline
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e =>
                      F({ ...form, dueDate: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Hours
                  <input
                    type="number"
                    min=".25"
                    step=".25"
                    value={form.estimatedHours}
                    onChange={e =>
                      F({
                        ...form,
                        estimatedHours: +e.target.value
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={e =>
                    F({ ...form, priority: e.target.value })
                  }
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <button disabled={!subjects.length}>
                Create task
              </button>

            </form>
          </section>

          <section className="panel">

            <div className="row">
              <div>
                <small className="eyebrow">YOUR TO-DO LIST</small>
                <h2>Study tasks</h2>
              </div>

              <button className="light" onClick={load}>
                Refresh ↻
              </button>
            </div>

            {!tasks.length ? (
              <p className="empty">
                No tasks yet. Add a subject and create your first task.
              </p>
            ) : (
              <div className="tasklist">

                {tasks.map(t => (
                  <article key={t._id}>

                    <div>
                      <b>{t.title}</b>
                      <p>
                        {t.subject?.name} · Due{" "}
                        {new Date(t.dueDate).toLocaleDateString()}
                      </p>
                    </div>

                    <span className={"priority " + t.priority.toLowerCase()}>
                      {t.priority}
                    </span>

                    <div className="taskactions">
                      <small>{t.estimatedHours}h</small>

                      <select
                        value={t.status}
                        onChange={e => update(t._id, e.target.value)}
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>

                      <button
                        className="del"
                        onClick={() => remove(t._id)}
                      >
                        Delete
                      </button>
                    </div>

                  </article>
                ))}

              </div>
            )}

          </section>
        </div>

        <footer>
          React · Angular · Node.js · Express · MongoDB · Python · LangChain · MCP
        </footer>

      </main>
    </div>
  );
}
