import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, allow } from "../middleware/auth";
import { upload } from "../middleware/upload";
import { getActiveConfig } from "../services/scoring";
import { parseBody, filesToDocs, createApplication, updateApplication, purgeDocuments } from "../services/applications";

const router = Router();
router.use(authenticate);

async function inStatus(id: string, statuses: string[], res: any) {
  const a = await prisma.application.findUnique({ where: { id } });
  if (!a) { res.status(404).json({ error: "Data tidak ditemukan" }); return null; }
  if (!statuses.includes(a.status)) { res.status(400).json({ error: `Status harus ${statuses.join("/")}, sekarang ${a.status}` }); return null; }
  return a;
}

const note = (v: any) => (v ? String(v) : null);
const uid = (req: any) => req.user.id as string;

router.get("/summary", async (req, res) => {
  const rows = await prisma.application.groupBy({ by: ["status"], _count: { _all: true } });
  res.json(Object.fromEntries(rows.map((r) => [r.status, r._count._all])));
});

router.get("/doc/:docId", async (req, res) => {
  const d = await prisma.document.findUnique({ where: { id: req.params.docId } });
  if (!d) return res.status(404).json({ error: "Dokumen tidak ditemukan" });
  res.setHeader("Content-Type", d.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(d.fileName)}"`);
  res.send(Buffer.from(d.data));
});

router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Number(req.query.pageSize) || 20);
  const q = String(req.query.q || "").trim();
  const where: any = {};
  if (req.query.status) where.status = String(req.query.status);
  if (q) where.OR = [{ studentName: { contains: q } }, { nis: { contains: q } }, { ticketCode: { contains: q } }];

  const [data, total] = await Promise.all([
    prisma.application.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.application.count({ where }),
  ]);
  res.json({ data, total, page, pageSize });
});

router.get("/:id", async (req, res) => {
  const a = await prisma.application.findUnique({
    where: { id: req.params.id },
    include: {
      createdBy: { select: { name: true } },
      assessor: { select: { name: true } },
      decidedBy: { select: { name: true } },
      documents: { select: { id: true, type: true, fileName: true, mimeType: true, size: true } },
      corrections: { orderBy: { createdAt: "desc" }, include: { by: { select: { name: true } } } },
    },
  });
  if (!a) return res.status(404).json({ error: "Data tidak ditemukan" });
  res.json(a);
});

router.post("/", allow("Operator"), upload, async (req, res) => {
  const parsed = parseBody(req.body);
  if ("error" in parsed) return res.status(400).json({ error: parsed.error });
  const r = await createApplication(parsed.fields, filesToDocs(req.files), { source: "OPERATOR", status: "SUBMITTED", createdById: uid(req) });
  if ("error" in r) return res.status(409).json({ error: r.error });
  res.status(201).json(r.app);
});

router.put("/:id", allow("Operator"), upload, async (req, res) => {
  if (!(await inStatus(req.params.id, ["PENDING_VERIFICATION", "SUBMITTED"], res))) return;
  const parsed = parseBody(req.body);
  if ("error" in parsed) return res.status(400).json({ error: parsed.error });
  const r = await updateApplication(req.params.id, parsed.fields, filesToDocs(req.files));
  if ("error" in r) return res.status(409).json({ error: r.error });
  res.json(r.app);
});

router.patch("/:id/verify", allow("Operator"), async (req, res) => {
  if (!(await inStatus(req.params.id, ["PENDING_VERIFICATION"], res))) return;
  res.json(await prisma.application.update({ where: { id: req.params.id }, data: { status: "SUBMITTED" } }));
});

router.patch("/:id/invalid", allow("Operator", "Assessor"), async (req, res) => {
  if (!req.body.note) return res.status(400).json({ error: "Catatan wajib diisi" });
  if (!(await inStatus(req.params.id, ["PENDING_VERIFICATION", "SUBMITTED"], res))) return;
  const app = await prisma.application.update({
    where: { id: req.params.id },
    data: { status: "INVALID_DATA", invalidNote: String(req.body.note), canResubmit: !!req.body.canResubmit },
  });
  await purgeDocuments(app.id);
  res.json(app);
});

router.patch("/:id/assess", allow("Assessor"), async (req, res) => {
  if (!(await inStatus(req.params.id, ["SUBMITTED"], res))) return;
  const recommended = !!req.body.recommended;
  const app = await prisma.application.update({
    where: { id: req.params.id },
    data: {
      status: recommended ? "RECOMMENDED" : "NOT_RECOMMENDED",
      assessorNote: note(req.body.note), assessorId: uid(req), assessedAt: new Date(),
    },
  });
  if (!recommended) await purgeDocuments(app.id);
  res.json(app);
});

router.patch("/:id/cancel-assess", allow("Assessor"), async (req, res) => {
  if (!(await inStatus(req.params.id, ["RECOMMENDED"], res))) return;
  res.json(await prisma.application.update({
    where: { id: req.params.id },
    data: { status: "SUBMITTED", assessorId: null, assessorNote: null, assessedAt: null },
  }));
});

router.patch("/:id/survey", allow("Assessor"), async (req, res) => {
  const score = Number(req.body.score);
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    return res.status(400).json({ error: "Nilai survei harus bilangan bulat 0-100" });
  }
  if (!(await inStatus(req.params.id, ["RECOMMENDED"], res))) return;

  const config = await getActiveConfig();
  let status = "SURVEYED";
  const auto: any = {};
  if (config && score >= config.surveyApprove) {
    status = "APPROVED";
    auto.decisionNote = `Disetujui otomatis (nilai survei >= ${config.surveyApprove})`;
  } else if (config && score < config.surveyReject) {
    status = "REJECTED";
    auto.decisionNote = `Ditolak otomatis (nilai survei < ${config.surveyReject})`;
  }
  if (status !== "SURVEYED") auto.decidedAt = new Date();

  const app = await prisma.application.update({
    where: { id: req.params.id },
    data: { status, surveyScore: score, surveyNote: note(req.body.note), surveyedAt: new Date(), ...auto },
  });
  if (status === "REJECTED") await purgeDocuments(app.id);
  res.json(app);
});

router.patch("/:id/decide", allow(), async (req, res) => {
  if (!(await inStatus(req.params.id, ["SURVEYED"], res))) return;
  const approved = !!req.body.approved;
  const app = await prisma.application.update({
    where: { id: req.params.id },
    data: { status: approved ? "APPROVED" : "REJECTED", decisionNote: note(req.body.note), decidedById: uid(req), decidedAt: new Date() },
  });
  if (!approved) await purgeDocuments(app.id);
  res.json(app);
});

const ROLLBACK: Record<string, { to: string; clear: any }> = {
  APPROVED: { to: "SURVEYED", clear: { decisionNote: null, decidedById: null, decidedAt: null } },
  SURVEYED: { to: "RECOMMENDED", clear: { surveyScore: null, surveyNote: null, surveyedAt: null, decisionNote: null, decidedById: null, decidedAt: null } },
  RECOMMENDED: { to: "SUBMITTED", clear: { assessorId: null, assessorNote: null, assessedAt: null } },
};

router.patch("/:id/rollback", allow(), async (req, res) => {
  if (!req.body.reason) return res.status(400).json({ error: "Alasan wajib diisi" });
  const a = await inStatus(req.params.id, Object.keys(ROLLBACK), res);
  if (!a) return;
  const { to, clear } = ROLLBACK[a.status];
  const [app] = await prisma.$transaction([
    prisma.application.update({ where: { id: a.id }, data: { status: to, ...clear } }),
    prisma.correction.create({ data: { applicationId: a.id, action: "ROLLBACK", fromStatus: a.status, toStatus: to, reason: String(req.body.reason), byId: uid(req) } }),
  ]);
  res.json(app);
});

router.patch("/:id/nis-reopen", allow(), async (req, res) => {
  if (!req.body.reason) return res.status(400).json({ error: "Alasan wajib diisi" });
  const a = await inStatus(req.params.id, ["REJECTED", "NOT_RECOMMENDED", "INVALID_DATA"], res);
  if (!a) return;
  const open = !!req.body.open;
  const [app] = await prisma.$transaction([
    prisma.application.update({ where: { id: a.id }, data: { nisReopened: open } }),
    prisma.correction.create({ data: { applicationId: a.id, action: open ? "REOPEN_NIS" : "CLOSE_NIS", fromStatus: a.status, reason: String(req.body.reason), byId: uid(req) } }),
  ]);
  res.json(app);
});

export default router;
