import { randomInt } from "node:crypto";
import { prisma } from "../lib/prisma";
import { pick } from "../lib/pick";
import { calculateScore, getActiveConfig } from "./scoring";

const TEXT = ["academicYear", "nis", "studentName", "className", "address", "parentName", "parentJob"];
const HOUSE = ["Milik", "Sewa", "Menumpang"];
const DOC_TYPES = { sktm: "SKTM", kk: "KK", incomeProof: "INCOME_PROOF" } as const;

export const PURGE_STATUSES = ["REJECTED", "NOT_RECOMMENDED", "INVALID_DATA"];

const BAD_REQUEST = "Data tidak lengkap atau tidak valid";
const FIELD_LABEL: Record<string, string> = {
  academicYear: "Tahun Ajaran", nis: "NIS", studentName: "Nama Siswa", className: "Kelas",
  address: "Alamat", parentName: "Nama Orang Tua/Wali", parentJob: "Pekerjaan Orang Tua",
};
const MAX_INCOME = 1_000_000_000;
const MAX_DEPENDENTS = 20;

// Tahun ajaran berjalan (Juli-Juni), mis. Des 2026 -> "2026/2027". Dipakai server untuk form siswa.
export function currentAcademicYear(now = new Date()) {
  const y = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${y}/${y + 1}`;
}

// Hasil: { fields } bila valid, { error } berisi pesan yang menyebut field bermasalah.
export function parseBody(raw: any): { fields: any } | { error: string } {
  const b = pick(raw, [...TEXT, "gender", "parentIncome", "dependents", "houseStatus"]);
  for (const k of TEXT) {
    if (!String(b[k] ?? "").trim()) return { error: `${FIELD_LABEL[k]} wajib diisi` };
  }
  const year = String(b.academicYear).trim().replace(/\s*[-–]\s*/, "/");
  const m = /^(\d{4})\/(\d{4})$/.exec(year);
  if (!m || Number(m[2]) !== Number(m[1]) + 1) return { error: "Tahun Ajaran harus berformat 2026/2027" };

  if (!["L", "P"].includes(b.gender)) return { error: "Jenis Kelamin wajib dipilih" };
  if (!HOUSE.includes(b.houseStatus)) return { error: "Status Rumah wajib dipilih" };

  // String kosong tidak boleh dianggap 0 (Number("") === 0)
  if (String(b.parentIncome ?? "").trim() === "") return { error: "Penghasilan per bulan wajib diisi" };
  if (String(b.dependents ?? "").trim() === "") return { error: "Jumlah tanggungan wajib diisi" };
  const income = Number(b.parentIncome);
  const dependents = Number(b.dependents);
  if (!Number.isInteger(income) || income < 0 || income > MAX_INCOME) return { error: "Penghasilan harus bilangan bulat rupiah yang wajar (0 - 1.000.000.000)" };
  if (!Number.isInteger(dependents) || dependents < 0 || dependents > MAX_DEPENDENTS) return { error: `Jumlah tanggungan harus bilangan bulat 0 - ${MAX_DEPENDENTS}` };

  return {
    fields: {
      ...Object.fromEntries(TEXT.map((k) => [k, String(b[k]).trim()])),
      academicYear: year, gender: b.gender, parentIncome: income, dependents, houseStatus: b.houseStatus,
    },
  };
}

export function filesToDocs(files: any) {
  const out: any[] = [];
  for (const [field, type] of Object.entries(DOC_TYPES)) {
    const f = files?.[field]?.[0];
    if (f) out.push({ type, fileName: f.originalname, mimeType: f.mimetype, size: f.size, data: f.buffer });
  }
  return out;
}

const flagsFrom = (types: string[]) => ({
  hasSktm: types.includes("SKTM"), hasKk: types.includes("KK"), hasIncomeProof: types.includes("INCOME_PROOF"),
});

export const purgeDocuments = (applicationId: string) => prisma.document.deleteMany({ where: { applicationId } });

export async function nisAvailable(nis: string, academicYear: string, excludeId?: string) {
  const last = await prisma.application.findFirst({
    where: { nis, academicYear, ...(excludeId ? { id: { not: excludeId } } : {}) },
    orderBy: { createdAt: "desc" },
  });
  if (!last) return true;
  return last.nisReopened || (last.status === "INVALID_DATA" && last.canResubmit === true);
}

const NIS_TAKEN = "NIS ini sudah memiliki pengajuan pada tahun ajaran ini.";

async function newTicketCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    const code = "NYL-" + Array.from({ length: 6 }, () => chars[randomInt(chars.length)]).join("");
    if (!(await prisma.application.findFirst({ where: { ticketCode: code }, select: { id: true } }))) return code;
  }
}

export async function createApplication(fields: any, docs: any[], meta: { source: string; status: string; createdById?: string }) {
  if (!(await nisAvailable(fields.nis, fields.academicYear))) return { error: NIS_TAKEN };
  const config = await getActiveConfig();
  if (!config) return { error: "Bobot penilaian belum ada. Jalankan npm run db:seed" };

  const flags = flagsFrom(docs.map((d) => d.type));
  const { total, detail } = calculateScore({ ...fields, ...flags }, config);
  const app = await prisma.application.create({
    data: {
      ...fields, ...flags,
      autoScore: total, scoreDetail: JSON.stringify(detail), scoringVersion: config.version,
      ticketCode: await newTicketCode(),
      source: meta.source, status: meta.status, createdById: meta.createdById,
      documents: { create: docs },
    },
    select: { id: true, ticketCode: true },
  });
  return { app };
}

export async function updateApplication(id: string, fields: any, docs: any[]) {
  const cur = await prisma.application.findUniqueOrThrow({ where: { id } });
  if ((fields.nis !== cur.nis || fields.academicYear !== cur.academicYear) &&
      !(await nisAvailable(fields.nis, fields.academicYear, id))) return { error: NIS_TAKEN };
  const config = await getActiveConfig();
  if (!config) return { error: "Bobot penilaian belum ada. Jalankan npm run db:seed" };

  for (const d of docs) await prisma.document.deleteMany({ where: { applicationId: id, type: d.type } });
  if (docs.length) await prisma.document.createMany({ data: docs.map((d) => ({ ...d, applicationId: id })) });
  const types = (await prisma.document.findMany({ where: { applicationId: id }, select: { type: true } })).map((d) => d.type);

  const flags = flagsFrom(types);
  const { total, detail } = calculateScore({ ...fields, ...flags }, config);
  const app = await prisma.application.update({
    where: { id },
    data: { ...fields, ...flags, autoScore: total, scoreDetail: JSON.stringify(detail), scoringVersion: config.version },
  });
  return { app };
}
