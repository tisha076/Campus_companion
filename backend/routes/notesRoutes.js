
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const allowedCategories = [
  "Lecture Note",
  "Exam Prep",
  "Project",
  "General"
];

const getUserId = (req) =>
  req.user?.user_id ?? req.user?.id;

// GET ALL NOTES
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found."
      });
    }

    const [rows] = await db.execute(
      `SELECT
        note_id AS id,
        title,
        course_code AS courseCode,
        category,
        content,
        DATE_FORMAT(created_at, '%b %d, %Y') AS date
       FROM study_notes
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      notes: rows
    });

  } catch (error) {
    console.error("Fetch notes error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch notes."
    });
  }
});

// CREATE NOTE
router.post("/", verifyToken, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { title, courseCode, category, content } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found."
      });
    }

    if (
      !title?.trim() ||
      !courseCode?.trim() ||
      !content?.trim() ||
      !allowedCategories.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid note details."
      });
    }

    const [result] = await db.execute(
      `INSERT INTO study_notes
       (user_id, title, course_code, category, content)
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        title.trim(),
        courseCode.trim(),
        category,
        content.trim()
      ]
    );

    res.status(201).json({
      success: true,
      message: "Note created successfully.",
      noteId: result.insertId
    });

  } catch (error) {
    console.error("Create note error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create note."
    });
  }
});

// DELETE NOTE
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = getUserId(req);
    const noteId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found."
      });
    }

    if (!Number.isInteger(noteId) || noteId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID."
      });
    }

    const [result] = await db.execute(
      `DELETE FROM study_notes
       WHERE note_id = ? AND user_id = ?`,
      [noteId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Note not found."
      });
    }

    res.json({
      success: true,
      message: "Note deleted successfully."
    });

  } catch (error) {
    console.error("Delete note error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete note."
    });
  }
});

export default router;
