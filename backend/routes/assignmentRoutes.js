
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET PERSONAL ASSIGNMENTS
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [assignments] = await db.execute(
      `SELECT
        assignment_id AS id,
        title,
        course_code AS courseCode,
        DATE_FORMAT(due_date, '%Y-%m-%d') AS dueDate,
        due_time AS dueTime,
        status,
        priority
       FROM personal_assignments
       WHERE user_id = ?
       ORDER BY due_date ASC, assignment_id DESC`,
      [userId]
    );

    res.json({
      success: true,
      assignments
    });
  } catch (error) {
    console.error("Get assignments error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve assignments."
    });
  }
});

// CREATE PERSONAL ASSIGNMENT
router.post("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const {
      title,
      courseCode,
      dueDate,
      dueTime,
      priority
    } = req.body;

    if (!title?.trim() || !courseCode?.trim() || !dueDate) {
      return res.status(400).json({
        success: false,
        message: "Title, course code and due date are required."
      });
    }

    if (!["High", "Medium", "Low"].includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority."
      });
    }

    const [result] = await db.execute(
      `INSERT INTO personal_assignments
        (user_id, title, course_code, due_date, due_time, status, priority)
       VALUES (?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        userId,
        title.trim(),
        courseCode.trim(),
        dueDate,
        dueTime || "11:59 PM",
        priority
      ]
    );

    res.status(201).json({
      success: true,
      message: "Assignment created successfully.",
      assignmentId: result.insertId
    });
  } catch (error) {
    console.error("Create assignment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create assignment."
    });
  }
});

// UPDATE ASSIGNMENT STATUS
router.patch("/:id/status", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const assignmentId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    if (!["Pending", "In Progress", "Completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment status."
      });
    }

    const [result] = await db.execute(
      `UPDATE personal_assignments
       SET status = ?
       WHERE assignment_id = ? AND user_id = ?`,
      [status, assignmentId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found."
      });
    }

    res.json({
      success: true,
      message: "Assignment status updated successfully."
    });
  } catch (error) {
    console.error("Update assignment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update assignment."
    });
  }
});

// DELETE PERSONAL ASSIGNMENT
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    const [result] = await db.execute(
      `DELETE FROM personal_assignments
       WHERE assignment_id = ? AND user_id = ?`,
      [assignmentId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found."
      });
    }

    res.json({
      success: true,
      message: "Assignment deleted successfully."
    });
  } catch (error) {
    console.error("Delete assignment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete assignment."
    });
  }
});

export default router;
