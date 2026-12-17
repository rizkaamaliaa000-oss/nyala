import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET belum diisi di backend/.env");
export const JWT_SECRET: string = process.env.JWT_SECRET;
export const AUTH_COOKIE = "auth_token";

function readToken(req: any): string | null {
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === AUTH_COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
  }
  const h = req.headers.authorization;
  return h?.startsWith("Bearer ") ? h.split(" ")[1] : null;
}

export const authenticate = async (req: any, res: any, next: any) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: "Unauthorized: Login required" });
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findFirst({
      where: { id: decoded.id, is_active: true },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) return res.status(401).json({ error: "Invalid token" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

export const allow = (...roles: string[]) => (req: any, res: any, next: any) => {
  if (req.user?.role === "Admin" || roles.includes(req.user?.role)) return next();
  res.status(403).json({ error: "Forbidden: akses ditolak untuk role ini" });
};
