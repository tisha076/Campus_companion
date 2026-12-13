
import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ======================================
// HELPER: NORMALIZE EMAIL
// ======================================

const normalizeEmail = (email) => {
  return String(email || "").trim().toLowerCase();
};

// ======================================
// HELPER: CREATE USER
// ======================================

const createUser = async ({
  full_name,
  email,
  password,
  student_id = null,
  department = null,
  role,
}) => {
  const normalizedName = String(full_name).trim();
  const normalizedEmail = normalizeEmail(email);

  const hashedPassword = await bcrypt.hash(password, 10);

  const [result] = await db.execute(
    `INSERT INTO users
      (full_name, email, password, student_id, department, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      normalizedName,
      normalizedEmail,
      hashedPassword,
      student_id || null,
      department || null,
      role,
    ]
  );

  return {
    user_id: result.insertId,
    full_name: normalizedName,
    email: normalizedEmail,
    student_id: student_id || null,
    department: department || null,
    role,
  };
};

// ======================================
// HELPER: CHECK EXISTING EMAIL
// ======================================

const findUserByEmail = async (email) => {
  const [users] = await db.execute(
    `SELECT user_id, email
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [normalizeEmail(email)]
  );

  return users[0] || null;
};

// ======================================
// PUBLIC USER REGISTRATION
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
      invitation_code,
    } = req.body || {};

    const selectedRole = String(role || "Student")
      .trim()
      .toLowerCase();

    const normalizedEmail = normalizeEmail(email);

    if (!full_name?.trim() || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    if (!["student", "teacher"].includes(selectedRole)) {
      return res.status(403).json({
        success: false,
        message:
          "Admin accounts can only be created by an existing administrator.",
      });
    }

    if (
      selectedRole === "student" &&
      (!student_id?.trim() || !department?.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Student ID and department are required for students.",
      });
    }

    if (selectedRole === "teacher" && !department?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Department is required for teachers.",
      });
    }

    if (selectedRole === "teacher") {
      const configuredCode = process.env.TEACHER_INVITATION_CODE;

      if (!configuredCode) {
        return res.status(500).json({
          success: false,
          message: "Teacher registration is not configured.",
        });
      }

      if (
        !invitation_code ||
        invitation_code !== configuredCode
      ) {
        return res.status(403).json({
          success: false,
          message: "Invalid teacher invitation code.",
        });
      }
    }

    const existingEmail = await findUserByEmail(normalizedEmail);

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    if (selectedRole === "student") {
      const [existingStudent] = await db.execute(
        `SELECT user_id
         FROM users
         WHERE student_id = ?
         LIMIT 1`,
        [student_id.trim()]
      );

      if (existingStudent.length > 0) {
        return res.status(409).json({
          success: false,
          message: "This student ID is already registered.",
        });
      }
    }

    const newUser = await createUser({
      full_name,
      email: normalizedEmail,
      password,
      student_id:
        selectedRole === "student"
          ? student_id.trim()
          : null,
      department: department || null,
      role: selectedRole === "teacher" ? "Teacher" : "Student",
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      user: newUser,
    });

  } catch (error) {
    console.error("Registration error:", {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
    });

    return res.status(500).json({
      success: false,
      message: "Server error during registration.",
    });
  }
};

// ======================================
// ADMIN CREATES ANOTHER ADMIN
// ======================================

export const createAdmin = async (req, res) => {
  try {
    const { full_name, email, password, department } =
      req.body || {};

    if (!full_name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    const normalizedEmail = normalizeEmail(email);

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    const newAdmin = await createUser({
      full_name,
      email: normalizedEmail,
      password,
      student_id: null,
      department: department || null,
      role: "Admin",
    });

    return res.status(201).json({
      success: true,
      message: "Admin account created successfully.",
      user: newAdmin,
    });

  } catch (error) {
    console.error("Admin creation error:", {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
    });

    return res.status(500).json({
      success: false,
      message: "Server error creating admin account.",
    });
  }
};

// ======================================
// USER LOGIN
// ======================================

export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = normalizeEmail(email);

    // Check database connection and retrieve account.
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
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!users || users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = users[0];

    if (!user.password) {
      throw new Error("User password field is missing.");
    }

    // Verify password.
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Verify JWT configuration.
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    // Generate JWT.
    const token = jwt.sign(
      {
        user_id: user.user_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    // Never return the password or password hash.
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        student_id: user.student_id,
        department: user.department,
        role: user.role,
      },
    });

  } catch (error) {
    // Diagnostic logging without exposing credentials.
    console.error("Login error details:", {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
    });

    return res.status(500).json({
      success: false,
      message: "Server error during login.",
    });
  }
};

// ======================================
// GET CURRENT LOGGED-IN USER
// ======================================

export const getMe = async (req, res) => {
  try {
    if (!req.user?.user_id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const [users] = await db.execute(
      `SELECT
        user_id,
        full_name,
        email,
        student_id,
        department,
        role
       FROM users
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.user_id]
    );

    if (!users || users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully.",
      user: users[0],
    });

  } catch (error) {
    console.error("Get current user error:", {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
    });

    return res.status(500).json({
      success: false,
      message: "Server error retrieving user.",
    });
  }
};
