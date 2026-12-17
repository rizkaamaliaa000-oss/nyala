import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_WEIGHTS } from "../src/services/scoring";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@mail.com" },
    update: {},
    create: { name: "Admin Sekolah", email: "admin@mail.com", role: "Admin", passwordHash },
  });
  if (!(await prisma.scoringConfig.findUnique({ where: { version: 1 } }))) {
    await prisma.scoringConfig.create({
      data: { version: 1, ...DEFAULT_WEIGHTS, isActive: true, note: "Bobot awal", createdById: admin.id },
    });
  }
  console.log("Seed selesai: admin@mail.com / password123, bobot v1");
}

main().finally(() => prisma.$disconnect());
