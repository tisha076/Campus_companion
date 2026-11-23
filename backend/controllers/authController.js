
import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ======================================
// STUDENT REGISTRATION
// ======================================

export const register = async (req, res) => {
  try {
    const {
      full_name,
      email,
      password,
      student_id,
      department
    } = req.body;

    if (
      !full_name ||
      !email ||
      !password ||
      !student_id ||
      !department
    ) {
      return res.status(400).json({
        message: "All fields are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters."
      });
    }

    const [existingUsers] = await db.execute(
      "SELECT user_id FROM users WHERE email = ? OR student_id = ?",
      [email, student_id]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        message: "Email or student ID already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // New registrations are students.
    const role = "Student";

    const [result] = await db.execute(
      `INSERT INTO users
       (full_name, email, password, student_id, department, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        full_name,
        email,
        hashedPassword,
        student_id,
        department,
        role
      ]
    );

    return res.status(201).json({
      message: "Registration successful.",
      user: {
        user_id: result.insertId,
        full_name,
        email,
        student_id,
        department,
        role
      }
    });

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Server error during registration."
    });
  }
};


// ======================================
// USER LOGIN
// ======================================

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const [users] = await db.execute(
      `SELECT
        user_id,
        full_name,
        email,
        password,
        student_id,
        department,
        role
       FROM users
       WHERE email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        student_id: user.student_id,
        department: user.department,
        role: user.role
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Server error during login."
    });
  }
};


// ======================================
// GET CURRENT LOGGED-IN USER
// ======================================

export const getMe = async (req, res) => {
  try {
    const [users] = await db.execute(
      `SELECT
        user_id,
        full_name,
        email,
        student_id,
        department,
        role
       FROM users
       WHERE user_id = ?`,
      [req.user.user_id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    return res.status(200).json({
      message: "User retrieved successfully.",
      user: users[0]
    });

  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      message: "Server error retrieving user."
    });
  }
};
