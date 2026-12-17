import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { authenticate, allow } from "../middleware/auth";
import { pick } from "../lib/pick";

const router = Router();
const ROLES = ["Admin", "Operator", "Assessor"];

router.get("/", authenticate, allow(), async (req, res) => {
  res.json(await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, is_active: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  }));
});

router.post("/", authenticate, allow(), async (req, res) => {
  const { name, email, password, role } = pick(req.body, ["name", "email", "password", "role"]);
  if (!name || !email || !password || !ROLES.includes(role)) {
    return res.status(400).json({ error: "Nama, email, password, dan role (Admin/Operator/Assessor) wajib diisi" });
  }
  if (String(password).length < 8) return res.status(400).json({ error: "Password minimal 8 karakter" });
  const user = await prisma.user.create({
    data: { name, email: String(email).trim(), role, passwordHash: await bcrypt.hash(String(password), 10) },
    select: { id: true, name: true, email: true, role: true },
  });
  res.status(201).json(user);
});

export default router;
