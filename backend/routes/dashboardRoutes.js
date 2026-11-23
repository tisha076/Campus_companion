
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET DASHBOARD DATA
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [courses] = await db.execute(
      `SELECT c.course_id, c.course_code, c.course_name,
              c.credit_hours
       FROM courses c
       INNER JOIN student_courses sc
       ON c.course_id = sc.course_id
       WHERE sc.user_id = ?`,
      [userId]
    );

    const [assignments] = await db.execute(
      `SELECT a.assignment_id, a.title, a.due_date,
              a.priority, c.course_code,
              COALESCE(sa.status, 'Pending') AS status
       FROM assignments a
       INNER JOIN courses c ON a.course_id = c.course_id
       INNER JOIN student_courses sc ON c.course_id = sc.course_id
       LEFT JOIN student_assignments sa
         ON a.assignment_id = sa.assignment_id
         AND sa.user_id = ?
       WHERE sc.user_id = ?
       ORDER BY a.due_date ASC`,
      [userId, userId]
    );

    const [announcements] = await db.execute(
      `SELECT announcement_id, title, summary,
              category, author, created_at
       FROM announcements
       ORDER BY created_at DESC
       LIMIT 5`
    );

    const [schedule] = await db.execute(
      `SELECT r.routine_id, c.course_code, c.course_name,
              r.day_of_week, r.start_time, r.end_time,
              r.room, r.instructor, r.class_type
       FROM class_routine r
       INNER JOIN courses c ON r.course_id = c.course_id
       INNER JOIN student_courses sc ON c.course_id = sc.course_id
       WHERE sc.user_id = ?
       ORDER BY r.start_time ASC`,
      [userId]
    );

    res.status(200).json({
      message: "Dashboard data retrieved successfully.",
      courses,
      assignments,
      announcements,
      schedule
    });

  } catch (error) {
    console.error("Dashboard error:", error);

    res.status(500).json({
      message: "Failed to retrieve dashboard data."
    });
  }
});

// UPDATE ASSIGNMENT STATUS
router.patch(
  "/assignments/:assignmentId/status",
  verifyToken,
  async (req, res) => {
    try {
      const userId = req.user.user_id;
      const assignmentId = Number(req.params.assignmentId);
      const { status } = req.body;

      if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
        return res.status(400).json({
          message: "Invalid assignment ID."
        });
      }

      if (!["Pending", "Completed"].includes(status)) {
        return res.status(400).json({
          message: "Invalid assignment status."
        });
      }

      // Check whether this assignment belongs to an enrolled course
      const [assignment] = await db.execute(
        `SELECT a.assignment_id
         FROM assignments a
         INNER JOIN student_courses sc
           ON a.course_id = sc.course_id
         WHERE a.assignment_id = ?
           AND sc.user_id = ?`,
        [assignmentId, userId]
      );

      if (assignment.length === 0) {
        return res.status(404).json({
          message: "Assignment not found for this student."
        });
      }

      // Insert or update the student's assignment status
      await db.execute(
        `INSERT INTO student_assignments
          (user_id, assignment_id, status)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status)`,
        [userId, assignmentId, status]
      );

      res.status(200).json({
        message: "Assignment status updated successfully.",
        assignmentId,
        status
      });

    } catch (error) {
      console.error("Assignment update error:", error);

      res.status(500).json({
        message: "Failed to update assignment status."
      });
    }
  }
);

export default router;
