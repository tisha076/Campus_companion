
import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ======================================
// CREATE USER ACCOUNT
// ======================================

const createUser = async ({
  full_name,
  email,
  password,
  student_id = null,
  department = null,
  role
}) => {
  const hashedPassword = await bcrypt.hash(password, 10);

  const [result] = await db.execute(
    `INSERT INTO users
      (full_name, email, password, student_id, department, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      full_name.trim(),
      email.trim().toLowerCase(),
      hashedPassword,
      student_id || null,
      department || null,
      role
    ]
  );

  return {
    user_id: result.insertId,
    full_name: full_name.trim(),
    email: email.trim().toLowerCase(),
    student_id: student_id || null,
    department: department || null,
    role
  };
};

// ======================================
// PUBLIC REGISTRATION
// Student: public
// Teacher: invitation code required
// Admin: not allowed publicly
// ======================================

export const register = async (req, res) => {
  try {
    const {
      full_name,
      email,
      password,
      student_id,
      department,
      role,
      invitation_code
    } = req.body;

    const selectedRole = String(role || "Student").trim().toLowerCase();

    if (!full_name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Full name, email, and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters."
      });
    }

    if (!["student", "teacher"].includes(selectedRole)) {
      return res.status(403).json({
        message: "Admin accounts can only be created by an existing administrator."
      });
    }

    if (selectedRole === "student" && (!student_id?.trim() || !department?.trim())) {
      return res.status(400).json({
        message: "Student ID and department are required for students."
      });
    }

    if (selectedRole === "teacher" && !department?.trim()) {
      return res.status(400).json({
        message: "Department is required for teachers."
      });
    }

    if (selectedRole === "teacher") {
      if (!process.env.TEACHER_INVITATION_CODE) {
        return res.status(500).json({
          message: "Teacher registration is not configured."
        });
      }

      if (
        !invitation_code ||
        invitation_code !== process.env.TEACHER_INVITATION_CODE
      ) {
        return res.status(403).json({
          message: "Invalid teacher invitation code."
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingEmail] = await db.execute(
      "SELECT user_id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existingEmail.length > 0) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    if (selectedRole === "student") {
      const [existingStudent] = await db.execute(
        "SELECT user_id FROM users WHERE student_id = ?",
        [student_id.trim()]
      );

      if (existingStudent.length > 0) {
        return res.status(409).json({
          message: "This student ID is already registered."
        });
      }
    }

    const newUser = await createUser({
      full_name,
      email: normalizedEmail,
      password,
      student_id: selectedRole === "student" ? student_id.trim() : null,
      department: department || null,
      role: selectedRole === "teacher" ? "Teacher" : "Student"
    });

    return res.status(201).json({
      message: "Registration successful.",
      user: newUser
    });

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Server error during registration."
    });
  }
};

// ======================================
// ADMIN CREATES ANOTHER ADMIN
// Protected by verifyToken + authorizeRole
// ======================================

export const createAdmin = async (req, res) => {
  try {
    const { full_name, email, password, department } = req.body;

    if (!full_name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Full name, email, and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingUsers] = await db.execute(
      "SELECT user_id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    const newAdmin = await createUser({
      full_name,
      email: normalizedEmail,
      password,
      student_id: null,
      department: department || null,
      role: "Admin"
    });

    return res.status(201).json({
      message: "Admin account created successfully.",
      user: newAdmin
    });

  } catch (error) {
    console.error("Admin creation error:", error);

    return res.status(500).json({
      message: "Server error creating admin account."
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
      [email.trim().toLowerCase()]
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
