const bcrypt = require("bcrypt");
const { connectToDb, disconnectDatabase } = require("../config/db");
const env = require("../config/env");
const Admin = require("../models/Admin");

async function main() {
  const name = env.INITIAL_ADMIN_NAME;
  const email = env.INITIAL_ADMIN_EMAIL;
  const password = env.INITIAL_ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      "INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be set in environment variables."
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error("INITIAL_ADMIN_PASSWORD must be at least 10 characters long.");
    process.exit(1);
  }

  if (
    env.NODE_ENV === "production" &&
    (email.toLowerCase() === "admin@aquapure-example.com" ||
      password === "ChangeMeStrongPassword!123")
  ) {
    console.error(
      "Refusing to run setupAdmin with .env.example placeholder credentials in NODE_ENV=production."
    );
    process.exit(1);
  }

  await connectToDb();

  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin account already exists for ${email}. No changes made.`);
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await Admin.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    status: "active",
  });

  console.log(`Initial admin created: ${admin.email} (${admin._id.toString()})`);
  await disconnectDatabase();
}

main().catch(async (error) => {
  console.error("Admin setup failed:", error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
