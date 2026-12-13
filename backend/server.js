
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Subject from "./models/Subject.js";
import Task from "./models/Task.js";
import User from "./models/User.js";
import auth from "./middleware/auth.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://localhost:4200"
  ]
}));

app.use(express.json());


// ================= HOME =================

app.get("/", (req, res) => {
  res.json({
    message: "StudySync API is running"
  });
});


// ================= REGISTER =================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password
    });

    await user.save();

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// ================= LOGIN =================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// ================= CURRENT USER =================

app.get("/api/auth/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json(user);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// ================= GET SUBJECTS =================

app.get("/api/subjects", auth, async (req, res) => {
  try {
    const subjects = await Subject.find({
      user: req.user.userId
    }).sort({ name: 1 });

    res.json(subjects);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});


// ================= ADD SUBJECT =================

app.post("/api/subjects", auth, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();

    if (!name) {
      return res.status(400).json({
        error: "Subject name is required"
      });
    }

    const subject = await Subject.create({
      name,
      user: req.user.userId
    });

    res.status(201).json(subject);

  } catch (error) {
    res.status(400).json({
      error: error.code === 11000
        ? "Subject already exists"
        : error.message
    });
  }
});


// ================= DELETE SUBJECT =================

app.delete("/api/subjects/:id", auth, async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!subject) {
      return res.status(404).json({
        error: "Subject not found"
      });
    }

    await Task.deleteMany({
      subject: subject._id,
      user: req.user.userId
    });

    res.json({
      message: "Subject and related tasks deleted"
    });

  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});


// ================= GET TASKS =================

app.get("/api/tasks", auth, async (req, res) => {
  try {
    const filter = {
      user: req.user.userId
    };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.subject) {
      filter.subject = req.query.subject;
    }

    const tasks = await Task.find(filter)
      .populate("subject", "name color")
      .sort({ dueDate: 1 });

    res.json(tasks);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});


// ================= ADD TASK =================

app.post("/api/tasks", auth, async (req, res) => {
  try {
    const {
      title,
      subject,
      dueDate,
      estimatedHours,
      priority
    } = req.body;

    if (!title || !subject || !dueDate) {
      return res.status(400).json({
        error: "Title, subject and due date are required"
      });
    }

    const validSubject = await Subject.findOne({
      _id: subject,
      user: req.user.userId
    });

    if (!validSubject) {
      return res.status(403).json({
        error: "Invalid subject"
      });
    }

    const task = await Task.create({
      title,
      subject,
      dueDate,
      estimatedHours,
      priority,
      user: req.user.userId
    });

    await task.populate("subject", "name color");

    res.status(201).json(task);

  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});


// ================= UPDATE TASK =================

app.patch("/api/tasks/:id", auth, async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "dueDate",
      "estimatedHours",
      "priority",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.subject !== undefined || updates.user !== undefined) {
      return res.status(400).json({
        error: "Subject and user cannot be changed this way"
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.userId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate("subject", "name color");

    if (!task) {
      return res.status(404).json({
        error: "Task not found"
      });
    }

    res.json(task);

  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});


// ================= DELETE TASK =================

app.delete("/api/tasks/:id", auth, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!task) {
      return res.status(404).json({
        error: "Task not found"
      });
    }

    res.json({
      message: "Task deleted"
    });

  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});


// ================= ADMIN SUMMARY =================

app.get("/api/admin/summary", auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const [
      subjects,
      tasks,
      completed,
      pending,
      inProgress
    ] = await Promise.all([
      Subject.countDocuments({ user: userId }),
      Task.countDocuments({ user: userId }),
      Task.countDocuments({
        user: userId,
        status: "Completed"
      }),
      Task.countDocuments({
        user: userId,
        status: "Pending"
      }),
      Task.countDocuments({
        user: userId,
        status: "In Progress"
      })
    ]);

    res.json({
      subjects,
      tasks,
      completed,
      pending,
      inProgress
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});


// ================= DATABASE CONNECTION =================

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing from .env");
  process.exit(1);
}

mongoose.connect(
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/studysync"
)
.then(() => {
  console.log("MongoDB connected successfully");

  app.listen(PORT, () => {
    console.log(
      `StudySync API running on http://localhost:${PORT}`
    );
  });
})
.catch(error => {
  console.error(
    "MongoDB connection failed:",
    error.message
  );

  process.exit(1);
});
