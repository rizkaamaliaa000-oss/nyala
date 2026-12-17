import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, allow } from "../middleware/auth";
import { activateConfig } from "../services/scoring";

const router = Router();
const KEYS = ["wIncome", "wDependents", "wHouse", "wDocuments", "threshold", "surveyApprove", "surveyReject"] as const;

router.get("/config", authenticate, allow("Operator", "Assessor"), async (req, res) => {
  const history = await prisma.scoringConfig.findMany({
    orderBy: { version: "desc" },
    include: { createdBy: { select: { name: true } } },
  });
  res.json({ active: history.find((h) => h.isActive) ?? history[0] ?? null, history });
});

router.post("/config", authenticate, allow(), async (req, res) => {
  const v: any = Object.fromEntries(KEYS.map((k) => [k, Number(req.body[k])]));
  if (KEYS.some((k) => !Number.isInteger(v[k]) || v[k] < 0 || v[k] > 100)) {
    return res.status(400).json({ error: "Semua bobot dan ambang harus bilangan bulat 0-100" });
  }
  if (v.wIncome + v.wDependents + v.wHouse + v.wDocuments !== 100) {
    return res.status(400).json({ error: "Total bobot harus tepat 100" });
  }
  if (v.surveyReject >= v.surveyApprove) {
    return res.status(400).json({ error: "Ambang auto-tolak harus lebih kecil dari ambang auto-setuju" });
  }

  const existing = await prisma.scoringConfig.findFirst({ where: v });
  if (existing) {
    return res.json({ ...(await activateConfig(existing.id)), reused: true });
  }

  const last = await prisma.scoringConfig.findFirst({ orderBy: { version: "desc" } });
  const created = await prisma.scoringConfig.create({
    data: { ...v, version: (last?.version ?? 0) + 1, note: req.body.note ? String(req.body.note) : null, createdById: (req as any).user.id },
  });
  res.status(201).json({ ...(await activateConfig(created.id)), reused: false });
});

router.post("/config/:id/activate", authenticate, allow(), async (req, res) => {
  res.json(await activateConfig(req.params.id));
});

export default router;
