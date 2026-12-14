
import jwt from "jsonwebtoken";

// ======================================
// VERIFY JWT TOKEN
// ======================================

export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("AUTHENTICATION FAILED:", {
        method: req.method,
        path: req.originalUrl,
        reason: "Missing authentication token",
      });

      return res.status(401).json({
        success: false,
        message: "Access denied. Authentication token required.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;

    if (req.user.role) {
      req.user.role = String(req.user.role)
        .trim()
        .toLowerCase();
    }

    console.log("\n========== AUTHENTICATED REQUEST ==========");
    console.log({
      method: req.method,
      path: req.originalUrl,
      userId: req.user.user_id,
      role: req.user.role,
    });
    console.log("============================================\n");

    next();
  } catch (error) {
    console.error("TOKEN VERIFICATION ERROR:", {
      method: req.method,
      path: req.originalUrl,
      message: error.message,
    });

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

// ======================================
// CHECK USER ROLE
// ======================================

export const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = String(req.user?.role || "")
      .trim()
      .toLowerCase();

    const permittedRoles = allowedRoles.map((role) =>
      String(role).trim().toLowerCase()
    );

    const authorized = permittedRoles.includes(userRole);

    console.log("\n========== ROLE AUTHORIZATION ==========");
    console.log({
      method: req.method,
      path: req.originalUrl,
      userId: req.user?.user_id,
      receivedRole: userRole,
      allowedRoles: permittedRoles,
      authorized,
    });
    console.log("========================================\n");

    if (!userRole || !authorized) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
        receivedRole: userRole || "missing",
        requiredRoles: permittedRoles,
      });
    }

    next();
  };
};
