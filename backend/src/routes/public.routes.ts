import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { upload } from "../middleware/upload";
import { parseBody, filesToDocs, createApplication, currentAcademicYear } from "../services/applications";

const router = Router();

router.use(rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: "Terlalu banyak permintaan, coba lagi beberapa menit lagi" },
}));

router.post("/applications", upload, async (req, res) => {
  // Tahun ajaran ditentukan server agar siswa tidak bisa mengakali aturan satu NIS per tahun ajaran
  const parsed = parseBody({ ...req.body, academicYear: currentAcademicYear() });
  if ("error" in parsed) return res.status(400).json({ error: parsed.error });
  const r = await createApplication(parsed.fields, filesToDocs(req.files), { source: "STUDENT", status: "PENDING_VERIFICATION" });
  if ("error" in r) return res.status(409).json({ error: r.error });
  res.status(201).json({ ticketCode: r.app.ticketCode });
});

router.post("/status", async (req, res) => {
  const ticketCode = String(req.body.ticketCode || "").trim().toUpperCase();
  const nis = String(req.body.nis || "").trim();
  const a = ticketCode && nis ? await prisma.application.findFirst({ where: { ticketCode, nis } }) : null;
  if (!a) return res.status(404).json({ error: "Tiket tidak ditemukan. Periksa kode tiket dan NIS." });
  res.json({
    studentName: a.studentName, status: a.status, createdAt: a.createdAt, updatedAt: a.updatedAt,
    invalidNote: a.status === "INVALID_DATA" ? a.invalidNote : null,
    canResubmit: a.status === "INVALID_DATA" ? a.canResubmit : null,
  });
});

export default router;
