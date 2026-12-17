import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { JWT_SECRET, AUTH_COOKIE } from "../middleware/auth";

const router = Router();
const isProd = process.env.NODE_ENV === "production";
const cookieOptions = { httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/" };

// Batasi percobaan login gagal per IP (percobaan berhasil tidak dihitung)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { error: "Terlalu banyak percobaan login, coba lagi beberapa menit lagi" },
});

router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email dan password wajib diisi" });

  const user = await prisma.user.findFirst({ where: { email: String(email).trim(), is_active: true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "1d" });
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.post("/logout", (req, res) => {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
  res.json({ message: "Logged out" });
});

export default router;
