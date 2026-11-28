
import express from "express";
import db from "../config/db.js";
import {
  verifyToken,
  authorizeRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ======================================
// STUDENT: VIEW OWN ATTENDANCE
// ======================================

router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user?.user_id ?? req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found."
      });
    }

    const [records] = await db.execute(
      `SELECT
        a.attendance_id,
        a.user_id,
        a.course_id,
        COALESCE(c.course_code, CONCAT('COURSE-', a.course_id)) AS course_code,
        COALESCE(c.course_name, 'Course') AS course_name,
        a.class_date,
        a.status
       FROM attendance a
       LEFT JOIN courses c ON a.course_id = c.course_id
       WHERE a.user_id = ?
       ORDER BY a.class_date DESC`,
      [userId]
    );

    res.json({
      success: true,
      attendance: records
    });

  } catch (error) {
    console.error("Student attendance error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch attendance."
    });
  }
});

// ======================================
// TEACHER: VIEW ASSIGNED COURSES
// ======================================

router.get(
  "/teacher/courses",
  verifyToken,
  authorizeRole("teacher"),
  async (req, res) => {
    try {
      const teacherId = req.user?.user_id ?? req.user?.id;

      const [courses] = await db.execute(
        `SELECT
          c.course_id,
          c.course_code,
          c.course_name,
          c.department,
          c.credit_hours
         FROM teacher_courses tc
         INNER JOIN courses c ON tc.course_id = c.course_id
         WHERE tc.teacher_id = ?
         ORDER BY c.course_code`,
        [teacherId]
      );

      res.json({
        success: true,
        courses
      });

    } catch (error) {
      console.error("Teacher courses error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch teacher courses."
      });
    }
  }
);

// ======================================
// TEACHER: VIEW STUDENTS IN A COURSE
// ======================================

router.get(
  "/teacher/courses/:courseId/students",
  verifyToken,
  authorizeRole("teacher"),
  async (req, res) => {
    try {
      const teacherId = req.user?.user_id ?? req.user?.id;
      const courseId = Number(req.params.courseId);

      if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID."
        });
      }

      const [assignedCourses] = await db.execute(
        `SELECT course_id
         FROM teacher_courses
         WHERE teacher_id = ? AND course_id = ?`,
        [teacherId, courseId]
      );

      if (assignedCourses.length === 0) {
        return res.status(403).json({
          success: false,
          message: "This course is not assigned to you."
        });
      }

      const [students] = await db.execute(
        `SELECT
          u.user_id,
          u.full_name,
          u.email,
          u.student_id,
          sc.semester,
          sc.academic_year
         FROM student_courses sc
         INNER JOIN users u ON u.user_id = sc.user_id
         WHERE sc.course_id = ?
         ORDER BY u.full_name`,
        [courseId]
      );

      res.json({
        success: true,
        students
      });

    } catch (error) {
      console.error("Course students error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch course students."
      });
    }
  }
);

// ======================================
// TEACHER: MARK AND SAVE ATTENDANCE
// ======================================

router.post(
  "/teacher/mark",
  verifyToken,
  authorizeRole("teacher"),
  async (req, res) => {
    const teacherId = req.user?.user_id ?? req.user?.id;

    const {
      course_id,
      class_date,
      records
    } = req.body;

    const courseId = Number(course_id);

    if (
      !Number.isInteger(courseId) ||
      courseId <= 0 ||
      typeof class_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(class_date) ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid course, date, and attendance records."
      });
    }

    const seenStudents = new Set();

    for (const record of records) {
      const studentId = Number(record.user_id);

      if (
        !Number.isInteger(studentId) ||
        studentId <= 0 ||
        !["Present", "Absent"].includes(record.status) ||
        seenStudents.has(studentId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid or duplicate student attendance record."
        });
      }

      seenStudents.add(studentId);
    }

    let connection;

    try {
      const [assignedCourses] = await db.execute(
        `SELECT course_id
         FROM teacher_courses
         WHERE teacher_id = ? AND course_id = ?`,
        [teacherId, courseId]
      );

      if (assignedCourses.length === 0) {
        return res.status(403).json({
          success: false,
          message: "This course is not assigned to you."
        });
      }

      connection = await db.getConnection();

      await connection.beginTransaction();

      for (const record of records) {
        const studentId = Number(record.user_id);

        const [enrollment] = await connection.execute(
          `SELECT user_id
           FROM student_courses
           WHERE user_id = ? AND course_id = ?`,
          [studentId, courseId]
        );

        if (enrollment.length === 0) {
          throw new Error(
            `Student ${studentId} is not enrolled in this course.`
          );
        }

        const [existing] = await connection.execute(
          `SELECT attendance_id
           FROM attendance
           WHERE user_id = ?
             AND course_id = ?
             AND class_date = ?
           ORDER BY attendance_id DESC
           LIMIT 1
           FOR UPDATE`,
          [studentId, courseId, class_date]
        );

        if (existing.length > 0) {
          await connection.execute(
            `UPDATE attendance
             SET status = ?
             WHERE attendance_id = ?`,
            [record.status, existing[0].attendance_id]
          );
        } else {
          await connection.execute(
            `INSERT INTO attendance
              (user_id, course_id, class_date, status)
             VALUES (?, ?, ?, ?)`,
            [studentId, courseId, class_date, record.status]
          );
        }
      }

      await connection.commit();

      res.json({
        success: true,
        message: "Attendance saved successfully."
      });

    } catch (error) {
      if (connection) {
        await connection.rollback();
      }

      console.error("Mark attendance error:", error);

      res.status(500).json({
        success: false,
        message: error.message || "Failed to save attendance."
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// ======================================
// TEACHER: VIEW COURSE ATTENDANCE HISTORY
// ======================================

router.get(
  "/teacher/courses/:courseId/history",
  verifyToken,
  authorizeRole("teacher"),
  async (req, res) => {
    try {
      const teacherId = req.user?.user_id ?? req.user?.id;
      const courseId = Number(req.params.courseId);

      if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID."
        });
      }

      const [assignedCourses] = await db.execute(
        `SELECT course_id
         FROM teacher_courses
         WHERE teacher_id = ? AND course_id = ?`,
        [teacherId, courseId]
      );

      if (assignedCourses.length === 0) {
        return res.status(403).json({
          success: false,
          message: "This course is not assigned to you."
        });
      }

      const [records] = await db.execute(
        `SELECT
          a.attendance_id,
          a.user_id,
          u.full_name,
          u.student_id,
          a.course_id,
          a.class_date,
          a.status
         FROM attendance a
         INNER JOIN users u ON u.user_id = a.user_id
         WHERE a.course_id = ?
         ORDER BY a.class_date DESC, u.full_name ASC`,
        [courseId]
      );

      res.json({
        success: true,
        attendance: records
      });

    } catch (error) {
      console.error("Attendance history error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch attendance history."
      });
    }
  }
);

// ======================================
// ADMIN: VIEW ALL CAMPUS ATTENDANCE
// READ-ONLY
// ======================================

router.get(
  "/admin/all",
  verifyToken,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const [records] = await db.execute(
        `SELECT
          a.attendance_id,
          a.user_id,
          u.full_name,
          u.student_id,
          u.email,
          a.course_id,
          c.course_code,
          c.course_name,
          a.class_date,
          a.status
         FROM attendance a
         INNER JOIN users u ON u.user_id = a.user_id
         LEFT JOIN courses c ON c.course_id = a.course_id
         ORDER BY a.class_date DESC, c.course_code ASC, u.full_name ASC`
      );

      const totalRecords = records.length;

      const presentCount = records.filter(
        (record) => record.status === "Present"
      ).length;

      const absentCount = records.filter(
        (record) => record.status === "Absent"
      ).length;

      const attendanceRate =
        totalRecords > 0
          ? Math.round((presentCount / totalRecords) * 100)
          : 0;

      res.json({
        success: true,
        summary: {
          totalRecords,
          presentCount,
          absentCount,
          attendanceRate
        },
        attendance: records
      });

    } catch (error) {
      console.error("Admin attendance error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch campus attendance records."
      });
    }
  }
);

export default router;
