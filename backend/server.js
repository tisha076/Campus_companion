
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import db from "./config/db.js";

// ======================================
// ROUTE IMPORTS
// ======================================

import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import notesRoutes from "./routes/notesRoutes.js";
import materialsRoutes from "./routes/materialsRoutes.js";
import cgpaRoutes from "./routes/cgpaRoutes.js";
import routineRoutes from "./routes/routineRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import lostAndFoundRoutes from "./routes/lostAndFoundRoutes.js";
import announcementRoutes from "./routes/announcementRoutes.js";
import eventsRoutes from "./routes/eventsRoutes.js";
import coursesRoutes from "./routes/coursesRoutes.js";

// NEW ADMIN STUDENT COURSE MANAGEMENT ROUTE
import adminStudentCoursesRoutes from "./routes/adminStudentCoursesRoutes.js";

// ======================================
// ENVIRONMENT CONFIGURATION
// ======================================

dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5000;

// ======================================
// CORS CONFIGURATION
// ======================================

const allowedOrigins = [
  "http://localhost:5173",
  "https://campuscompanion001.netlify.app",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an origin, such as Postman.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error("Not allowed by CORS.")
      );
    },
    credentials: true,
  })
);

// ======================================
// GLOBAL MIDDLEWARE
// ======================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// STATIC UPLOADS
// ======================================

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ======================================
// HEALTH CHECK
// ======================================

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    return res.status(200).json({
      success: true,
      message: "Campus Companion API is running.",
      database: "Connected",
    });
  } catch (error) {
    console.error("Database health check error:", error);

    return res.status(500).json({
      success: false,
      message: "API is running, but database connection failed.",
      database: "Disconnected",
    });
  }
});

// ======================================
// API ROUTES
// ======================================

app.use("/api/auth", authRoutes);

app.use("/api/dashboard", dashboardRoutes);

app.use("/api/attendance", attendanceRoutes);

app.use("/api/courses", coursesRoutes);

// NEW ADMIN STUDENT COURSE MANAGEMENT
app.use(
  "/api/admin/student-courses",
  adminStudentCoursesRoutes
);

app.use("/api/notes", notesRoutes);

app.use("/api/materials", materialsRoutes);

app.use("/api/cgpa", cgpaRoutes);

app.use("/api/routine", routineRoutes);

app.use("/api/assignments", assignmentRoutes);

app.use("/api/feedback", feedbackRoutes);

app.use("/api/lost-and-found", lostAndFoundRoutes);

app.use("/api/announcements", announcementRoutes);

app.use("/api/events", eventsRoutes);

// ======================================
// ROOT ROUTE
// ======================================

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to Campus Companion API.",
  });
});

// ======================================
// 404 HANDLER
// ======================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API endpoint not found.",
    path: req.originalUrl,
  });
});

// ======================================
// GLOBAL ERROR HANDLER
// ======================================

app.use((error, req, res, next) => {
  console.error("GLOBAL SERVER ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// ======================================
// START SERVER
// ======================================

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log("------------------------------------");
  console.log("Campus Companion Backend Started");
  console.log(`Port: ${PORT}`);
  console.log(`API: http://localhost:${PORT}`);
  console.log("------------------------------------");
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error("Server startup error:", error);
  }
});

export default app;
