
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const allowedCategories = [
  "Course",
  "Instructor",
  "Facilities",
  "Administration",
  "Other",
];

// ======================================
// GET STUDENT FEEDBACK
// ======================================

router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [feedback] = await db.execute(
      `SELECT
        feedback_id AS id,
        category,
        rating,
        message,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt
       FROM student_feedback
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      feedback,
    });
  } catch (error) {
    console.error("Get feedback error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve feedback.",
    });
  }
});

// ======================================
// SUBMIT STUDENT FEEDBACK
// ======================================

router.post("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const { category, rating, message } = req.body;

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid feedback category.",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Feedback must contain 1–2000 characters.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO student_feedback
        (user_id, category, rating, message)
       VALUES (?, ?, ?, ?)`,
      [
        userId,
        category,
        numericRating,
        message.trim(),
      ]
    );

    res.status(201).json({
      success: true,
      message: "Feedback submitted successfully!",
      feedbackId: result.insertId,
    });
  } catch (error) {
    console.error("Submit feedback error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to submit feedback.",
    });
  }
});

// ======================================
// DELETE STUDENT FEEDBACK
// ======================================

router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const feedbackId = Number(req.params.id);

    if (
      !Number.isInteger(feedbackId) ||
      feedbackId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid feedback ID.",
      });
    }

    const [result] = await db.execute(
      `DELETE FROM student_feedback
       WHERE feedback_id = ? AND user_id = ?`,
      [feedbackId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found.",
      });
    }

    res.json({
      success: true,
      message: "Feedback deleted successfully.",
    });
  } catch (error) {
    console.error("Delete feedback error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete feedback.",
    });
  }
});

export default router;
