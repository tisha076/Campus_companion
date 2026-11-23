
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const GRADE_POINTS = {
  "A+": 4.0,
  "A": 4.0,
  "A-": 3.7,
  "B+": 3.3,
  "B": 3.0,
  "B-": 2.7,
  "C+": 2.3,
  "C": 2.0,
  "D": 1.0,
  "F": 0.0
};

// GET SAVED CGPA RESULTS
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [semesters] = await db.execute(
      `SELECT *
       FROM cgpa_semesters
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );

    for (const semester of semesters) {
      const [courses] = await db.execute(
        `SELECT course_id, course_name, credits, grade, grade_point
         FROM cgpa_courses
         WHERE semester_id = ?`,
        [semester.semester_id]
      );

      semester.courses = courses;
    }

    res.json({
      success: true,
      semesters
    });

  } catch (error) {
    console.error("Fetch CGPA error:", error);

    res.status(500).json({
      message: "Failed to fetch CGPA results."
    });
  }
});

// SAVE SEMESTER RESULTS
router.post("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const {
      semesterName,
      previousGpa,
      previousCredits,
      courses
    } = req.body;

    if (
      !semesterName?.trim() ||
      !Array.isArray(courses) ||
      courses.length === 0
    ) {
      return res.status(400).json({
        message: "Semester name and course details are required."
      });
    }

    const prevGpa = Number(previousGpa);
    const prevCredits = Number(previousCredits);

    if (
      !Number.isFinite(prevGpa) ||
      prevGpa < 0 ||
      prevGpa > 4 ||
      !Number.isInteger(prevCredits) ||
      prevCredits < 0
    ) {
      return res.status(400).json({
        message: "Invalid previous GPA or credits."
      });
    }

    let totalCredits = 0;
    let totalPoints = 0;

    const validCourses = [];

    for (const course of courses) {
      const name = String(course.name || "").trim();
      const credits = Number(course.credits);
      const grade = String(course.grade || "").toUpperCase();

      if (
        !name ||
        !Number.isInteger(credits) ||
        credits < 1 ||
        credits > 6 ||
        GRADE_POINTS[grade] === undefined
      ) {
        return res.status(400).json({
          message: "Invalid course name, credits, or grade."
        });
      }

      const gradePoint = GRADE_POINTS[grade];

      totalCredits += credits;
      totalPoints += credits * gradePoint;

      validCourses.push({
        name,
        credits,
        grade,
        gradePoint
      });
    }

    const semesterGpa = totalPoints / totalCredits;

    const combinedCredits = prevCredits + totalCredits;

    const cumulativeCgpa =
      combinedCredits > 0
        ? (prevGpa * prevCredits + totalPoints) / combinedCredits
        : 0;

    const [result] = await db.execute(
      `INSERT INTO cgpa_semesters
       (user_id, semester_name, previous_gpa, previous_credits,
        semester_gpa, semester_credits, cumulative_cgpa)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        semesterName.trim(),
        prevGpa,
        prevCredits,
        semesterGpa,
        totalCredits,
        cumulativeCgpa
      ]
    );

    const semesterId = result.insertId;

    for (const course of validCourses) {
      await db.execute(
        `INSERT INTO cgpa_courses
         (semester_id, course_name, credits, grade, grade_point)
         VALUES (?, ?, ?, ?, ?)`,
        [
          semesterId,
          course.name,
          course.credits,
          course.grade,
          course.gradePoint
        ]
      );
    }

    res.status(201).json({
      success: true,
      message: "CGPA results saved successfully.",
      semesterId,
      semesterGpa: Number(semesterGpa.toFixed(2)),
      cumulativeCgpa: Number(cumulativeCgpa.toFixed(2))
    });

  } catch (error) {
    console.error("Save CGPA error:", error);

    res.status(500).json({
      message: "Failed to save CGPA results."
    });
  }
});

// DELETE A SAVED SEMESTER
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [result] = await db.execute(
      `DELETE FROM cgpa_semesters
       WHERE semester_id = ? AND user_id = ?`,
      [req.params.id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Semester record not found."
      });
    }

    res.json({
      success: true,
      message: "CGPA record deleted successfully."
    });

  } catch (error) {
    console.error("Delete CGPA error:", error);

    res.status(500).json({
      message: "Failed to delete CGPA record."
    });
  }
});

export default router;
