
import express from "express";
import db from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const allowedTypes = ["Lost", "Found"];
const allowedStatuses = ["Active", "Resolved"];

const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

// GET ALL LISTINGS
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { type, status, search } = req.query;

    const conditions = [];
    const params = [userId];

    if (type && allowedTypes.includes(type)) {
      conditions.push("item_type = ?");
      params.push(type);
    } else if (type) {
      return res.status(400).json({
        success: false,
        message: "Invalid item type.",
      });
    }

    if (status && allowedStatuses.includes(status)) {
      conditions.push("status = ?");
      params.push(status);
    } else if (status) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing status.",
      });
    }

    if (search && String(search).trim()) {
      conditions.push(
        "(item_name LIKE ? OR description LIKE ? OR location LIKE ?)"
      );

      const searchTerm = `%${String(search).trim()}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [items] = await db.execute(
      `SELECT
        item_id AS id,
        user_id AS userId,
        item_type AS itemType,
        item_name AS itemName,
        description,
        location,
        DATE_FORMAT(item_date, '%Y-%m-%d') AS itemDate,
        contact_info AS contactInfo,
        status,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt,
        (user_id = ?) AS isOwner
       FROM lost_and_found
       ${whereClause}
       ORDER BY created_at DESC`,
      params
    );

    res.json({
      success: true,
      items,
    });
  } catch (error) {
    console.error("Get Lost and Found listings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve listings.",
    });
  }
});

// CREATE A LOST OR FOUND LISTING
router.post("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const {
      itemType,
      itemName,
      description,
      location,
      itemDate,
      contactInfo,
    } = req.body;

    if (!allowedTypes.includes(itemType)) {
      return res.status(400).json({
        success: false,
        message: "Please select Lost or Found.",
      });
    }

    if (
      typeof itemName !== "string" ||
      !itemName.trim() ||
      itemName.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Item name is required and must be at most 150 characters.",
      });
    }

    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Description is required and must be at most 5000 characters.",
      });
    }

    if (
      typeof location !== "string" ||
      !location.trim() ||
      location.trim().length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "Location is required and must be at most 255 characters.",
      });
    }

    if (!isValidDate(itemDate)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid item date.",
      });
    }

    if (
      typeof contactInfo !== "string" ||
      !contactInfo.trim() ||
      contactInfo.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Contact information is required and must be at most 150 characters.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO lost_and_found
        (user_id, item_type, item_name, description, location, item_date, contact_info)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        itemType,
        itemName.trim(),
        description.trim(),
        location.trim(),
        itemDate,
        contactInfo.trim(),
      ]
    );

    res.status(201).json({
      success: true,
      message: "Listing created successfully!",
      itemId: result.insertId,
    });
  } catch (error) {
    console.error("Create Lost and Found listing error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create listing.",
    });
  }
});

// UPDATE LISTING STATUS (OWNER ONLY)
router.patch("/:id/status", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const itemId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Resolved.",
      });
    }

    const [result] = await db.execute(
      `UPDATE lost_and_found
       SET status = ?
       WHERE item_id = ? AND user_id = ?`,
      [status, itemId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Listing not found or you do not own it.",
      });
    }

    res.json({
      success: true,
      message: "Listing status updated successfully.",
    });
  } catch (error) {
    console.error("Update Lost and Found status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update listing status.",
    });
  }
});

// DELETE LISTING (OWNER ONLY)
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const itemId = Number(req.params.id);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID.",
      });
    }

    const [result] = await db.execute(
      `DELETE FROM lost_and_found
       WHERE item_id = ? AND user_id = ?`,
      [itemId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Listing not found or you do not own it.",
      });
    }

    res.json({
      success: true,
      message: "Listing deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Lost and Found listing error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete listing.",
    });
  }
});

export default router;
