
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import db from "./config/db.js";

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
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (such as health checks).
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS: " + origin));
    },
    credentials: true,
  })
);

// ======================================
// GENERAL MIDDLEWARE
// ======================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// STATIC FILES
// ======================================

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ======================================
// DATABASE HEALTH CHECK
// ======================================

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    return res.status(200).json({
      success: true,
      status: "connected",
      message: "Backend and MySQL are connected!",
    });
  } catch (error) {
    console.error("Database error:", error);

    return res.status(500).json({
      success: false,
      status: "disconnected",
      message: "Database connection failed.",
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
// TEMPORARY ATTENDANCE ROUTE TEST
// ======================================

app.get("/test-attendance-teacher", (req, res) => {
  return res.json({
    success: true,
    message: "Teacher attendance route test is working!",
    endpoint: "/api/attendance/teacher/courses",
  });
});

// ======================================
// OTHER TEST ENDPOINTS
// ======================================

app.get("/test-routine", (req, res) => {
  return res.json({
    success: true,
    message: "Routine route is working!",
  });
});

app.get("/test-assignments", (req, res) => {
  return res.json({
    success: true,
    message: "Personal assignments route is registered!",
    endpoint: "/api/assignments",
  });
});

app.get("/test-feedback", (req, res) => {
  return res.json({
    success: true,
    message: "Student feedback route is registered!",
    endpoint: "/api/feedback",
  });
});

app.get("/test-lost-and-found", (req, res) => {
  return res.json({
    success: true,
    message: "Lost and Found route is registered!",
    endpoint: "/api/lost-and-found",
  });
});

app.get("/test-announcements", (req, res) => {
  return res.json({
    success: true,
    message: "Announcements route is registered!",
    endpoint: "/api/announcements",
  });
});

app.get("/test-events", (req, res) => {
  return res.json({
    success: true,
    message: "Events route is registered!",
    endpoint: "/api/events",
  });
});

app.get("/test-courses", (req, res) => {
  return res.json({
    success: true,
    message: "Courses route is registered!",
    endpoint: "/api/courses",
  });
});

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {
  return res.json({
    success: true,
    message: "Welcome to Campus Companion API!",
    endpoints: [
      "/api/health",
      "/api/auth",
      "/api/dashboard",
      "/api/attendance",
      "/api/courses",
      "/api/notes",
      "/api/materials",
      "/api/cgpa",
      "/api/routine",
      "/api/assignments",
      "/api/feedback",
      "/api/lost-and-found",
      "/api/announcements",
      "/api/events",
    ],
  });
});

// ======================================
// 404 HANDLER
// ======================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message:
      "Route not found: " + req.method + " " + req.originalUrl,
  });
});

// ======================================
// GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  return res.status(500).json({
    success: false,
    message: err.message || "Internal server error.",
  });
});

// ======================================
// START SERVER
// ======================================

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log("");
  console.log("======================================");
  console.log("     CAMPUS COMPANION BACKEND");
  console.log("======================================");
  console.log("Server:        http://localhost:" + PORT);
  console.log("Health:        http://localhost:" + PORT + "/api/health");
  console.log("Attendance:    http://localhost:" + PORT + "/api/attendance");
  console.log("Courses:       http://localhost:" + PORT + "/api/courses");
  console.log("Routine:       http://localhost:" + PORT + "/api/routine");
  console.log("Assignments:   http://localhost:" + PORT + "/api/assignments");
  console.log("Feedback:      http://localhost:" + PORT + "/api/feedback");
  console.log("Lost & Found:  http://localhost:" + PORT + "/api/lost-and-found");
  console.log("Announcements: http://localhost:" + PORT + "/api/announcements");
  console.log("Events:        http://localhost:" + PORT + "/api/events");
  console.log("======================================");
  console.log("Allowed frontend origins:");
  allowedOrigins.forEach((origin) => console.log("- " + origin));
  console.log("======================================");
  console.log("Backend started successfully!");
  console.log("");
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error("Port " + PORT + " is already in use.");
    console.error("Stop the old backend process before restarting.");
  } else {
    console.error("Server startup error:", error);
  }
});

export default app;
