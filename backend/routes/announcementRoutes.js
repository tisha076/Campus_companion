
import express from "express";
import db from "../config/db.js";
import {
  verifyToken,
  authorizeRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// GET ALL ANNOUNCEMENTS
router.get("/", verifyToken, async (req, res) => {
  try {
    const [announcements] = await db.query(
      `SELECT
        announcement_id AS id,
        title,
        summary,
        category,
        author,
        user_id AS userId,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt,
        (user_id = ?) AS isOwner
       FROM announcements
       ORDER BY created_at DESC`,
      [req.user.user_id]
    );

    return res.status(200).json({
      success: true,
      announcements,
    });
  } catch (error) {
    console.error("Get announcements error:", error);
    return res.status(500).json({
      message: "Failed to fetch announcements.",
    });
  }
});

// CREATE ANNOUNCEMENT
router.post(
  "/",
  verifyToken,
  authorizeRole("Teacher", "Admin"),
  async (req, res) => {
    try {
      const { title, summary, category } = req.body;

      if (!title?.trim() || !summary?.trim() || !category?.trim()) {
        return res.status(400).json({
          message: "Title, summary and category are required.",
        });
      }

      if (title.trim().length > 200 || category.trim().length > 100) {
        return res.status(400).json({
          message: "Title or category exceeds the allowed length.",
        });
      }

      const [users] = await db.query(
        "SELECT full_name FROM users WHERE user_id = ?",
        [req.user.user_id]
      );

      if (!users.length) {
        return res.status(404).json({
          message: "User not found.",
        });
      }

      const [result] = await db.query(
        `INSERT INTO announcements
          (user_id, title, summary, category, author)
         VALUES (?, ?, ?, ?, ?)`,
        [
          req.user.user_id,
          title.trim(),
          summary.trim(),
          category.trim(),
          users[0].full_name,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Announcement created successfully.",
        announcementId: result.insertId,
      });
    } catch (error) {
      console.error("Create announcement error:", error);
      return res.status(500).json({
        message: "Failed to create announcement.",
      });
    }
  }
);

// UPDATE ANNOUNCEMENT
router.put(
  "/:id",
  verifyToken,
  authorizeRole("Teacher", "Admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { title, summary, category } = req.body;

      if (!title?.trim() || !summary?.trim() || !category?.trim()) {
        return res.status(400).json({
          message: "Title, summary and category are required.",
        });
      }

      if (title.trim().length > 200 || category.trim().length > 100) {
        return res.status(400).json({
          message: "Title or category exceeds the allowed length.",
        });
      }

      const isAdmin = req.user.role?.toLowerCase() === "admin";

      const [result] = await db.query(
        isAdmin
          ? `UPDATE announcements
             SET title = ?, summary = ?, category = ?
             WHERE announcement_id = ?`
          : `UPDATE announcements
             SET title = ?, summary = ?, category = ?
             WHERE announcement_id = ? AND user_id = ?`,
        isAdmin
          ? [title.trim(), summary.trim(), category.trim(), id]
          : [
              title.trim(),
              summary.trim(),
              category.trim(),
              id,
              req.user.user_id,
            ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Announcement not found or you cannot edit it.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Announcement updated successfully.",
      });
    } catch (error) {
      console.error("Update announcement error:", error);
      return res.status(500).json({
        message: "Failed to update announcement.",
      });
    }
  }
);

// DELETE ANNOUNCEMENT
router.delete(
  "/:id",
  verifyToken,
  authorizeRole("Teacher", "Admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const isAdmin = req.user.role?.toLowerCase() === "admin";

      const [result] = await db.query(
        isAdmin
          ? "DELETE FROM announcements WHERE announcement_id = ?"
          : "DELETE FROM announcements WHERE announcement_id = ? AND user_id = ?",
        isAdmin ? [id] : [id, req.user.user_id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Announcement not found or you cannot delete it.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Announcement deleted successfully.",
      });
    } catch (error) {
      console.error("Delete announcement error:", error);
      return res.status(500).json({
        message: "Failed to delete announcement.",
      });
    }
  }
);

export default router;
