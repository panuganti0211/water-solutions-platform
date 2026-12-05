const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const { ZodError } = require("zod");
const env = require("../config/env");
const { ApiError, sanitizeNoSqlPayload } = require("../utils/helpers");

const isTest = env.NODE_ENV === "test";

const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
    code: "RATE_LIMITED",
  },
});

const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please wait 15 minutes and try again.",
    code: "AUTH_RATE_LIMITED",
  },
});

const leadSubmitLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: isTest ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many enquiries submitted from this connection. Please wait a few minutes.",
    code: "ENQUIRY_RATE_LIMITED",
  },
});

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeNoSqlPayload(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = sanitizeNoSqlPayload(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = sanitizeNoSqlPayload(req.params);
  }
  next();
}

function validateRequest(schema, target = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (target === "body") {
      req.body = result.data;
    } else if (target === "query") {
      req.validatedQuery = result.data;
    } else {
      req.validatedParams = result.data;
    }
    next();
  };
}

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
      code: "INVALID_ID",
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      message: err.message,
      code: "MONGOOSE_VALIDATION_ERROR",
    });
    return;
  }

  if (typeof err === "object" && err !== null && err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : "field";
    res.status(409).json({
      success: false,
      message: `A record with that ${field} already exists.`,
      code: "DUPLICATE_KEY",
    });
    return;
  }

  console.error("Unhandled server error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    code: "INTERNAL_SERVER_ERROR",
  });
}

module.exports = {
  generalApiLimiter,
  authLoginLimiter,
  leadSubmitLimiter,
  sanitizeRequest,
  validateRequest,
  notFoundHandler,
  errorHandler,
};
