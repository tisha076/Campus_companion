
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user?.user_id ?? req.user?.id;

    console.log("Attendance user ID:", userId);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication token"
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

    console.log("Attendance records found:", records.length);

    res.json({
      success: true,
      attendance: records
    });

  } catch (error) {
    console.error("Attendance error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch attendance records"
    });
  }
});

export default router;
