
import express from "express";
import db from "../config/db.js";

const router = express.Router();

// GET ALL ROUTINES
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        id,
        course_id AS courseId,
        CASE day_of_week
          WHEN 'Monday' THEN 'Mon'
          WHEN 'Tuesday' THEN 'Tue'
          WHEN 'Wednesday' THEN 'Wed'
          WHEN 'Thursday' THEN 'Thu'
          WHEN 'Friday' THEN 'Fri'
          ELSE day_of_week
        END AS day,
        DATE_FORMAT(start_time, '%h:%i %p') AS startTime,
        DATE_FORMAT(end_time, '%h:%i %p') AS endTime,
        room_number AS room,
        instructor,
        class_type AS type
      FROM campus_routine
      ORDER BY FIELD(
        day_of_week,
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday'
      ), start_time
    `);

    res.status(200).json({
      success: true,
      count: rows.length,
      data: rows
    });

  } catch (error) {
    console.error("Routine error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch class routine."
    });
  }
});

export default router;
