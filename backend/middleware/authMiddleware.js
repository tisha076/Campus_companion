
import jwt from "jsonwebtoken";

// ======================================
// VERIFY JWT TOKEN
// ======================================
export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. Authentication token required.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;

    // Normalize role
    if (req.user.role) {
      req.user.role = String(req.user.role)
        .trim()
        .toLowerCase();
    }

    console.log("AUTHENTICATED USER:", {
      userId: req.user.user_id,
      role: req.user.role,
    });

    next();
  } catch (error) {
    console.error("TOKEN VERIFICATION ERROR:", error.message);

    return res.status(401).json({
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

    console.log("ROLE AUTHORIZATION CHECK:", {
      userId: req.user?.user_id,
      receivedRole: userRole,
      allowedRoles: permittedRoles,
      authorized: permittedRoles.includes(userRole),
    });

    if (!userRole || !permittedRoles.includes(userRole)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
        receivedRole: userRole || "missing",
        requiredRoles: permittedRoles,
      });
    }

    next();
  };
};
