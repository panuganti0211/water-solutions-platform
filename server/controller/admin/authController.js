const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const env = require("../../config/env");
const Admin = require("../../models/Admin");
const { ApiError, sendSuccess } = require("../../utils/helpers");

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() });
    if (!admin) {
      throw new ApiError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }
    if (admin.status !== "active") {
      throw new ApiError(403, "Admin account is deactivated", "ACCOUNT_DISABLED");
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const token = jwt.sign(
      {
        sub: admin._id.toString(),
        email: admin.email,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    res.cookie("admin_token", token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return sendSuccess(
      res,
      {
        token,
        admin: {
          id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          status: admin.status,
        },
      },
      200,
      "Login successful"
    );
  } catch (error) {
    next(error);
  }
}

async function logout(_req, res, next) {
  try {
    res.clearCookie("admin_token", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    });
    return sendSuccess(res, { loggedOut: true }, 200, "Logged out successfully");
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const admin = await Admin.findById(req.admin.id)
      .select("name email status createdAt")
      .lean();
    if (!admin) {
      throw new ApiError(404, "Admin not found", "NOT_FOUND");
    }
    return sendSuccess(res, {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      status: admin.status,
      createdAt: admin.createdAt,
    });
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const admin = await Admin.findById(req.admin.id);
    if (!admin) {
      throw new ApiError(404, "Admin not found", "NOT_FOUND");
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isMatch) {
      throw new ApiError(400, "Current password is incorrect", "INVALID_PASSWORD");
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();
    return sendSuccess(res, { updated: true }, 200, "Password updated successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { login, logout, getMe, changePassword };
