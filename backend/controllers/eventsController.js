
import db from "../config/db.js";

// ======================================
// GET ALL EVENTS
// ======================================
export const getAllEvents = async (req, res) => {
  try {
    const [events] = await db.query(
      `SELECT * FROM campus_events ORDER BY event_date ASC`
    );

    return res.status(200).json({
      success: true,
      events,
    });
  } catch (error) {
    console.error("GET EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events.",
    });
  }
};

// ======================================
// GET SINGLE EVENT
// ======================================
export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    const [events] = await db.query(
      "SELECT * FROM campus_events WHERE event_id = ?",
      [id]
    );

    if (events.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      event: events[0],
    });
  } catch (error) {
    console.error("GET EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
};

// ======================================
// CREATE EVENT
// ======================================
export const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      event_date,
      location,
      organizer,
    } = req.body;

    if (!title || !event_date || !location) {
      return res.status(400).json({
        success: false,
        message: "Title, event date, and location are required.",
      });
    }

    const [result] = await db.query(
      `INSERT INTO campus_events
       (title, description, event_date, location, organizer)
       VALUES (?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description || "",
        event_date,
        location.trim(),
        organizer || req.user?.full_name || "Campus Organizer",
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Event created successfully.",
      eventId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create event.",
    });
  }
};

// ======================================
// UPDATE EVENT
// ======================================
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      description,
      event_date,
      location,
      organizer,
    } = req.body;

    if (!title || !event_date || !location) {
      return res.status(400).json({
        success: false,
        message: "Title, event date, and location are required.",
      });
    }

    const [result] = await db.query(
      `UPDATE campus_events
       SET title = ?,
           description = ?,
           event_date = ?,
           location = ?,
           organizer = ?
       WHERE event_id = ?`,
      [
        title.trim(),
        description || "",
        event_date,
        location.trim(),
        organizer || "Campus Organizer",
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
    });
  } catch (error) {
    console.error("UPDATE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event.",
    });
  }
};

// ======================================
// DELETE EVENT
// ======================================
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      "DELETE FROM campus_events WHERE event_id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete event.",
    });
  }
};
