const jwt = require("jsonwebtoken");
const env = require("../config/env");
const Admin = require("../models/Admin");
const { ApiError } = require("../utils/helpers");

async function validateToken(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    const cookieToken = req.cookies?.admin_token;

    let token = "";
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    } else if (cookieToken) {
      token = cookieToken;
    }

    if (!token) {
      next(new ApiError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const admin = await Admin.findById(decoded.sub).select("name email status").lean();

    if (!admin || admin.status !== "active") {
      next(new ApiError(401, "Admin account is inactive or no longer exists", "UNAUTHORIZED"));
      return;
    }

    req.admin = {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
    };
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired authentication token", "INVALID_TOKEN"));
  }
}

function isAdmin(req, _res, next) {
  if (!req.admin) {
    next(new ApiError(401, "Authentication required", "UNAUTHORIZED"));
    return;
  }
  next();
}

module.exports = { validateToken, isAdmin };
