import bcrypt from "bcrypt";
import { connectDatabase, disconnectDatabase } from "../config/database";
import { env } from "../config/env";
import { UserModel } from "../modules/auth/auth.model";

async function seedAdmin(): Promise<void> {
  const email = env.ADMIN_BOOTSTRAP_EMAIL;
  const password = env.ADMIN_BOOTSTRAP_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD must be set in .env",
    );
  }
  const normalizedEmail = email.trim().toLowerCase();
  await connectDatabase(env.MONGO_URI);
  const existing = await UserModel.findOne({ email: normalizedEmail });
  if (existing) {
    if (existing.role !== "admin") {
      console.warn(
        `[Seed] User ${normalizedEmail} already exists with role "${existing.role}" (not modified).`,
      );
    } else {
      console.info(`[Seed] Admin already exists: ${normalizedEmail}`);
    }
    return;
  }
  await UserModel.create({
    firstName: "Admin",
    lastName: "User",
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role: "admin",
  });
  console.info(`[Seed] Admin created: ${normalizedEmail}`);
}

seedAdmin()
  .catch((err: unknown) => {
    console.error("[Seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    void disconnectDatabase();
  });
