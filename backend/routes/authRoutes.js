
import express from "express";

import {
  register,
  login,
  getMe,
  createAdmin
} from "../controllers/authController.js";

import {
  verifyToken,
  authorizeRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public registration: Student or invited Teacher
router.post("/register", register);

// Public login
router.post("/login", login);

// Protected: current logged-in user
router.get("/me", verifyToken, getMe);

// Protected: only existing Admins can create Admin accounts
router.post(
  "/admin/create",
  verifyToken,
  authorizeRole("admin"),
  createAdmin
);

export default router;
