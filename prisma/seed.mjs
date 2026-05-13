import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import bcrypt from "bcryptjs";

// The generated client.ts uses ESM, but we need to use a loader.
// Instead, import via the package.
console.log("Attempting direct import...");
