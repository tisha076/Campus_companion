
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// ======================================
// GET ALL COURSES
// ======================================

router.get("/", verifyToken, async (req, res) => {
  try {
    const { department, search } = req.query;

    let sql = `
      SELECT
        course_id,
        course_code,
        course_name,
        department,
        credit_hours
      FROM courses
      WHERE 1 = 1
    `;

    const params = [];

    if (department && department !== "All") {
      sql += " AND LOWER(department) = LOWER(?)";
      params.push(department);
    }

    if (search) {
      sql += `
        AND (
          course_code LIKE ?
          OR course_name LIKE ?
          OR department LIKE ?
        )
      `;

      const searchTerm = `%${search}%`;

      params.push(searchTerm, searchTerm, searchTerm);
    }

    sql += " ORDER BY department, course_code";

    const [courses] = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      courses,
    });
  } catch (error) {
    console.error("Get courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve courses.",
    });
  }
});

// ======================================
// GET ALL DEPARTMENTS
// ======================================

router.get("/departments", verifyToken, async (req, res) => {
  try {
    const [departments] = await db.query(`
      SELECT DISTINCT department
      FROM courses
      WHERE department IS NOT NULL
      AND department != ''
      ORDER BY department
    `);

    return res.status(200).json({
      success: true,
      departments: departments.map((item) => item.department),
    });
  } catch (error) {
    console.error("Get departments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve departments.",
    });
  }
});

// ======================================
// GET LOGGED-IN STUDENT'S DEPARTMENT
// ======================================

router.get("/my-department", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [users] = await db.query(
      "SELECT department FROM users WHERE user_id = ?",
      [userId]
    );

    if (users.length === 0 || !users[0].department) {
      return res.status(404).json({
        success: false,
        message: "Student department not found.",
      });
    }

    return res.status(200).json({
      success: true,
      department: users[0].department,
    });
  } catch (error) {
    console.error("Get student department error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve student department.",
    });
  }
});

// ======================================
// GET STUDENT'S ENROLLED COURSES
// ======================================

router.get("/my-enrollments", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [enrollments] = await db.query(
      `
      SELECT
        sc.id,
        sc.user_id,
        sc.course_id,
        sc.semester,
        sc.academic_year,
        c.course_code,
        c.course_name,
        c.department,
        c.credit_hours
      FROM student_courses sc
      INNER JOIN courses c
        ON sc.course_id = c.course_id
      WHERE sc.user_id = ?
      ORDER BY sc.academic_year DESC, sc.semester, c.course_code
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      enrollments,
    });
  } catch (error) {
    console.error("Get enrollments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve enrolled courses.",
    });
  }
});

// ======================================
// ENROLL IN A COURSE
// ======================================

router.post("/enroll", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const { courseId, semester, academicYear } = req.body;

    if (!courseId || !semester || !academicYear) {
      return res.status(400).json({
        success: false,
        message: "Course, semester, and academic year are required.",
      });
    }

    // Get student's department
    const [users] = await db.query(
      "SELECT department FROM users WHERE user_id = ?",
      [userId]
    );

    if (users.length === 0 || !users[0].department) {
      return res.status(400).json({
        success: false,
        message: "Your department is not configured.",
      });
    }

    // Find selected course
    const [courses] = await db.query(
      `
      SELECT course_id, department
      FROM courses
      WHERE course_id = ?
      `,
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    // Restrict enrollment to student's own department
    const studentDepartment = users[0].department.trim().toLowerCase();
    const courseDepartment = courses[0].department.trim().toLowerCase();

    if (studentDepartment !== courseDepartment) {
      return res.status(403).json({
        success: false,
        message: "You can only enroll in courses from your own department.",
      });
    }

    // Check duplicate enrollment
    const [existing] = await db.query(
      `
      SELECT id
      FROM student_courses
      WHERE user_id = ?
      AND course_id = ?
      AND semester = ?
      AND academic_year = ?
      `,
      [userId, courseId, semester, academicYear]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course for this semester.",
      });
    }

    // Create enrollment
    await db.query(
      `
      INSERT INTO student_courses
        (user_id, course_id, semester, academic_year)
      VALUES (?, ?, ?, ?)
      `,
      [userId, courseId, semester, academicYear]
    );

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in the course.",
    });
  } catch (error) {
    console.error("Course enrollment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to enroll in course.",
    });
  }
});

// ======================================
// DROP A COURSE
// ======================================

router.delete("/enroll/:courseId", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { courseId } = req.params;
    const { semester, academicYear } = req.body;

    if (!semester || !academicYear) {
      return res.status(400).json({
        success: false,
        message: "Semester and academic year are required.",
      });
    }

    const [result] = await db.query(
      `
      DELETE FROM student_courses
      WHERE user_id = ?
      AND course_id = ?
      AND semester = ?
      AND academic_year = ?
      `,
      [userId, courseId, semester, academicYear]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course dropped successfully.",
    });
  } catch (error) {
    console.error("Drop course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to drop course.",
    });
  }
});

export default router;
