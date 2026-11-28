
import express from "express";

import {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/eventsController.js";

import {
  verifyToken,
  authorizeRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All event routes require authentication
router.use(verifyToken);

// Students, teachers, and admins can view events
router.get("/", getAllEvents);
router.get("/:id", getEventById);

// Teachers and admins can manage events
router.post(
  "/",
  authorizeRole("teacher", "admin"),
  createEvent
);

router.put(
  "/:id",
  authorizeRole("teacher", "admin"),
  updateEvent
);

router.delete(
  "/:id",
  authorizeRole("teacher", "admin"),
  deleteEvent
);

export default router;
