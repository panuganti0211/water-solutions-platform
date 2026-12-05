const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const { connectToDb, disconnectDatabase } = require("./config/db");
const env = require("./config/env");
const {
  errorHandler,
  generalApiLimiter,
  notFoundHandler,
  sanitizeRequest,
} = require("./middleware/security");
const Admin = require("./models/Admin");
const adminRoutes = require("./routes/adminRoutes");
const publicRoutes = require("./routes/publicRoutes");
const { seedInitialCatalogue } = require("./scripts/seed");
const { ApiError, sendSuccess } = require("./utils/helpers");

function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  const allowedOrigins = env.CLIENT_URL.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : "";
        if (!origin || allowedOrigins.includes(normalizedOrigin) || env.NODE_ENV === "test") {
          callback(null, true);
          return;
        }
        callback(new ApiError(403, `CORS origin blocked: ${origin}`, "CORS_FORBIDDEN"));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  app.get("/health", (_req, res) => {
    sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
  });

  const apiRouter = express.Router();
  apiRouter.use(generalApiLimiter);
  apiRouter.get("/health", (_req, res) => {
    sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
  });

  apiRouter.use("/", publicRoutes);
  apiRouter.use("/admin", adminRoutes);

  app.use("/api/v1", apiRouter);
  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function ensureBootstrapForLocalMemoryDb() {
  if (!env.USE_IN_MEMORY_DB) return;

  await seedInitialCatalogue();

  if (env.INITIAL_ADMIN_EMAIL && env.INITIAL_ADMIN_PASSWORD) {
    const existing = await Admin.findOne({ email: env.INITIAL_ADMIN_EMAIL.toLowerCase() });
    if (!existing) {
      const passwordHash = await bcrypt.hash(env.INITIAL_ADMIN_PASSWORD, 12);
      await Admin.create({
        name: env.INITIAL_ADMIN_NAME,
        email: env.INITIAL_ADMIN_EMAIL.toLowerCase(),
        passwordHash,
        status: "active",
      });
      console.log(`Bootstrapped in-memory admin: ${env.INITIAL_ADMIN_EMAIL}`);
    }
  }
}

async function startServer() {
  await connectToDb();
  await ensureBootstrapForLocalMemoryDb();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`Water Solutions API server running on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log("Shutting down server gracefully...");
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
