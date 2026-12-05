const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { v2: cloudinary } = require("cloudinary");
const env = require("./env");

let memoryServer = null;

function resolveLocalMongodBinary() {
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }

  const candidateDirs = [
    path.resolve(process.cwd(), "node_modules/.cache/mongodb-memory-server"),
    path.resolve(process.cwd(), "../node_modules/.cache/mongodb-memory-server"),
  ];

  for (const dir of candidateDirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir);
    const mongodFile = files.find((f) => f.startsWith("mongod-"));
    if (mongodFile) {
      return path.join(dir, mongodFile);
    }
  }

  return undefined;
}

function isCloudinaryConfigured() {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function connectToDb() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.MONGODB_URI;

  if (env.USE_IN_MEMORY_DB) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const systemBinary = resolveLocalMongodBinary();
    memoryServer = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    uri = memoryServer.getUri();
    console.log("Connected using in-memory MongoDB instance for local development/testing");
  } else if (
    uri.includes("<username>") ||
    uri.includes("<password>") ||
    uri.includes("<cluster>")
  ) {
    throw new Error(
      "MONGODB_URI in server/.env still has template placeholders (<username>, <password>, <cluster>). Either set your real MongoDB/Atlas URI in server/.env, or set USE_IN_MEMORY_DB=true for local offline testing."
    );
  }

  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log("Database connected successfully");
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = {
  connectToDb,
  disconnectDatabase,
  resolveLocalMongodBinary,
  cloudinary,
  isCloudinaryConfigured,
};
