
import express from "express";
import db from "../config/db.js";
import {
  verifyToken,
  authorizeRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ======================================
// VALIDATE POSITIVE INTEGER IDs
// ======================================

const isValidId = (value) =>
  Number.isInteger(Number(value)) && Number(value) > 0;

// ======================================
// GET /students
// SEARCH STUDENTS BY NAME, EMAIL, OR ID
// ADMIN ONLY
// ======================================

router.get(
  "/students",
  verifyToken,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const search = String(req.query.search || "").trim();

      let sql = `
        SELECT
          user_id,
          full_name,
          email,
          student_id,
          department
        FROM users
        WHERE LOWER(role) = 'student'
      `;

      const params = [];

      if (search) {
        sql += `
          AND (
            full_name LIKE ?
            OR email LIKE ?
            OR student_id LIKE ?
            OR CAST(user_id AS CHAR) LIKE ?
          )
        `;

        const searchTerm = `%${search}%`;

        params.push(
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm
        );
      }

      sql += " ORDER BY full_name ASC LIMIT 50";

      const [students] = await db.query(sql, params);

      return res.status(200).json({
        success: true,
        students,
      });
    } catch (error) {
      console.error("Admin search students error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve students.",
      });
    }
  }
);

// ======================================
// GET /students/:studentId/courses
// GET ONE STUDENT'S ENROLLED COURSES
// ADMIN ONLY
// ======================================

router.get(
  "/students/:studentId/courses",
  verifyToken,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const { studentId } = req.params;

      if (!isValidId(studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const [students] = await db.query(
        `
          SELECT
            user_id,
            full_name,
            email,
            student_id,
            department
          FROM users
          WHERE user_id = ?
          AND LOWER(role) = 'student'
        `,
        [studentId]
      );

      if (students.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const [enrollments] = await db.query(
        `
          SELECT
            sc.id AS enrollment_id,
            sc.user_id,
            sc.course_id,
            sc.semester,
            sc.academic_year,
            c.course_code,
            c.course_name,
            c.department,
            c.credit_hours,
            c.is_active
          FROM student_courses sc
          INNER JOIN courses c
            ON sc.course_id = c.course_id
          WHERE sc.user_id = ?
          ORDER BY
            sc.academic_year DESC,
            sc.semester ASC,
            c.course_code ASC
        `,
        [studentId]
      );

      return res.status(200).json({
        success: true,
        student: students[0],
        enrollments,
      });
    } catch (error) {
      console.error("Admin get student courses error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve student's courses.",
      });
    }
  }
);

// ======================================
// DELETE /students/:studentId/enrollments/:enrollmentId
// REMOVE ONE ENROLLMENT FROM ONE STUDENT
// ADMIN ONLY
// ======================================

router.delete(
  "/students/:studentId/enrollments/:enrollmentId",
  verifyToken,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const { studentId, enrollmentId } = req.params;

      if (!isValidId(studentId) || !isValidId(enrollmentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student or enrollment ID.",
        });
      }

      const [students] = await db.query(
        `
          SELECT user_id
          FROM users
          WHERE user_id = ?
          AND LOWER(role) = 'student'
        `,
        [studentId]
      );

      if (students.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const [result] = await db.query(
        `
          DELETE FROM student_courses
          WHERE id = ?
          AND user_id = ?
        `,
        [enrollmentId, studentId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "This enrollment was not found for the selected student.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Student course enrollment removed successfully.",
      });
    } catch (error) {
      console.error("Admin remove student enrollment error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to remove student course enrollment.",
      });
    }
  }
);

export default router;
