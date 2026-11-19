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

  await connectDatabase(env.MONGO_URI);

  const existing = await UserModel.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.info(`[Seed] Admin already exists: ${email}`);
    return;
  }

  await UserModel.create({
    firstName: "Admin",
    lastName: "User",
    email,
    password: await bcrypt.hash(password, 10),
    role: "admin",
  });
  console.info(`[Seed] Admin created: ${email}`);
}

seedAdmin()
  .catch((err: unknown) => {
    console.error("[Seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    void disconnectDatabase();
  });

// run this file by npx tsx src/scripts/seed-admin.ts
