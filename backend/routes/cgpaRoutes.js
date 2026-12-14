
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Metropolitan University official grading scale
const GRADE_POINTS = {
  "A+": 4.00,
  "A": 3.75,
  "A-": 3.50,
  "B+": 3.25,
  "B": 3.00,
  "B-": 2.75,
  "C+": 2.50,
  "C": 2.25,
  "D": 2.00,
  "F": 0.00,

  // Special grades: excluded from GPA and attempted credits
  "I": 0.00,
  "W": 0.00,
  "S": 0.00,
  "AB": 0.00
};

const EXCLUDED_GRADES = ["I", "W", "S", "AB"];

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

    return res.status(200).json({
      success: true,
      semesters
    });
  } catch (error) {
    console.error("Fetch CGPA error:", error);

    return res.status(500).json({
      success: false,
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
        success: false,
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
        success: false,
        message: "Invalid previous GPA or credits."
      });
    }

    let totalCredits = 0;
    let totalPoints = 0;

    const validCourses = [];

    for (const course of courses) {
      const name = String(course.name || "").trim();
      const credits = Number(course.credits);
      const grade = String(course.grade || "").trim().toUpperCase();

      if (
        !name ||
        !Number.isInteger(credits) ||
        credits < 1 ||
        credits > 6 ||
        !Object.prototype.hasOwnProperty.call(GRADE_POINTS, grade)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid course name, credits, or grade."
        });
      }

      const gradePoint = GRADE_POINTS[grade];
      const excluded = EXCLUDED_GRADES.includes(grade);

      // I, W, S and AB are saved but excluded from GPA credits.
      // F is included in attempted credits with 0.00 grade points.
      if (!excluded) {
        totalCredits += credits;
        totalPoints += credits * gradePoint;
      }

      validCourses.push({
        name,
        credits,
        grade,
        gradePoint
      });
    }

    const semesterGpa =
      totalCredits > 0 ? totalPoints / totalCredits : 0;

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

    return res.status(201).json({
      success: true,
      message: "CGPA results saved successfully.",
      semesterId,
      semesterGpa: Number(semesterGpa.toFixed(2)),
      cumulativeCgpa: Number(cumulativeCgpa.toFixed(2)),
      semesterCredits: totalCredits
    });
  } catch (error) {
    console.error("Save CGPA error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save CGPA results."
    });
  }
});

// DELETE A SAVED SEMESTER
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const semesterId = Number(req.params.id);

    if (!Number.isInteger(semesterId) || semesterId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid semester ID."
      });
    }

    const [result] = await db.execute(
      `DELETE FROM cgpa_semesters
       WHERE semester_id = ? AND user_id = ?`,
      [semesterId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Semester record not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "CGPA record deleted successfully."
    });
  } catch (error) {
    console.error("Delete CGPA error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete CGPA results."
    });
  }
});

export default router;
