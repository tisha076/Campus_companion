


import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.resolve(__dirname, "../uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// PDF STORAGE
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`;

    cb(null, uniqueName);
  }
});

// PDF VALIDATION
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "application/pdf" &&
      path.extname(file.originalname).toLowerCase() === ".pdf"
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed."));
    }
  }
});

// GET ALL MATERIALS
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = String(req.user.user_id);

    const [materials] = await db.execute(
      `SELECT
        m.material_id AS id,
        m.title,
        c.course_code AS courseCode,
        m.file_url AS fileName,
        m.created_at AS createdAt
       FROM study_materials m
       JOIN courses c ON m.course_id = c.course_id
       WHERE m.uploaded_by = ?
       ORDER BY m.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      materials
    });

  } catch (error) {
    console.error("Fetch materials error:", error);

    res.status(500).json({
      message: "Failed to fetch materials."
    });
  }
});

// UPLOAD PDF
router.post(
  "/",
  verifyToken,
  (req, res, next) => {
    upload.single("pdf")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          message: error.message || "PDF upload failed."
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      const userId = String(req.user.user_id);

      const { title, courseCode } = req.body;

      if (!title?.trim() || !courseCode?.trim() || !req.file) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }

        return res.status(400).json({
          message: "Title, course code, and PDF file are required."
        });
      }

      // FIND COURSE ID USING COURSE CODE
      const [courses] = await db.execute(
        "SELECT course_id FROM courses WHERE course_code = ?",
        [courseCode.trim()]
      );

      if (courses.length === 0) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          message: "Course not found. Check the course code."
        });
      }

      const courseId = courses[0].course_id;

      // SAVE MATERIAL IN EXISTING TABLE
      await db.execute(
        `INSERT INTO study_materials
         (course_id, title, description, file_url, uploaded_by)
         VALUES (?, ?, ?, ?, ?)`,
        [
          courseId,
          title.trim(),
          null,
          req.file.filename,
          userId
        ]
      );

      res.status(201).json({
        success: true,
        message: "PDF uploaded successfully."
      });

    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Upload material error:", error);

      res.status(500).json({
        message: "Failed to save PDF."
      });
    }
  }
);

// DOWNLOAD PDF
router.get("/:id/download", verifyToken, async (req, res) => {
  try {
    const userId = String(req.user.user_id);

    const [materials] = await db.execute(
      `SELECT file_url
       FROM study_materials
       WHERE material_id = ? AND uploaded_by = ?`,
      [req.params.id, userId]
    );

    if (materials.length === 0) {
      return res.status(404).json({
        message: "Material not found."
      });
    }

    const filePath = path.join(
      uploadDir,
      path.basename(materials[0].file_url)
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "PDF file not found on server."
      });
    }

    res.download(filePath);

  } catch (error) {
    console.error("Download material error:", error);

    res.status(500).json({
      message: "Failed to download PDF."
    });
  }
});

// DELETE MATERIAL
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = String(req.user.user_id);

    const [materials] = await db.execute(
      `SELECT file_url
       FROM study_materials
       WHERE material_id = ? AND uploaded_by = ?`,
      [req.params.id, userId]
    );

    if (materials.length === 0) {
      return res.status(404).json({
        message: "Material not found."
      });
    }

    await db.execute(
      `DELETE FROM study_materials
       WHERE material_id = ? AND uploaded_by = ?`,
      [req.params.id, userId]
    );

    const filePath = path.join(
      uploadDir,
      path.basename(materials[0].file_url)
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: "Material deleted successfully."
    });

  } catch (error) {
    console.error("Delete material error:", error);

    res.status(500).json({
      message: "Failed to delete material."
    });
  }
});

export default router;
