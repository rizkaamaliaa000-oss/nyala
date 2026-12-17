import { prisma } from "../lib/prisma";

export interface Weights {
  wIncome: number;
  wDependents: number;
  wHouse: number;
  wDocuments: number;
}

export interface ScoreInput {
  parentIncome: number;
  dependents: number;
  houseStatus: string;
  hasSktm: boolean;
  hasKk: boolean;
  hasIncomeProof: boolean;
}

export const DEFAULT_WEIGHTS = { wIncome: 40, wDependents: 20, wHouse: 15, wDocuments: 25, threshold: 70, surveyApprove: 70, surveyReject: 50 };

export function calculateScore(a: ScoreInput, w: Weights) {
  const incomeRatio =
    a.parentIncome <= 1_500_000 ? 1 :
    a.parentIncome <= 2_500_000 ? 0.75 :
    a.parentIncome <= 3_500_000 ? 0.5 :
    a.parentIncome <= 5_000_000 ? 0.25 : 0;
  const depRatio = Math.min(1, Math.max(0, a.dependents) / 5);
  const houseRatio = a.houseStatus === "Menumpang" ? 1 : a.houseStatus === "Sewa" ? 0.67 : 0.2;
  const docRatio = (a.hasSktm ? 0.6 : 0) + (a.hasKk ? 0.2 : 0) + (a.hasIncomeProof ? 0.2 : 0);

  const detail = {
    income: Math.round(w.wIncome * incomeRatio),
    dependents: Math.round(w.wDependents * depRatio),
    house: Math.round(w.wHouse * houseRatio),
    documents: Math.round(w.wDocuments * docRatio),
  };
  const total = detail.income + detail.dependents + detail.house + detail.documents;
  return { total, detail };
}

export async function getActiveConfig() {
  return (
    (await prisma.scoringConfig.findFirst({ where: { isActive: true } })) ??
    (await prisma.scoringConfig.findFirst({ orderBy: { version: "desc" } }))
  );
}

export async function activateConfig(id: string) {
  const config = await prisma.scoringConfig.findUniqueOrThrow({ where: { id } });
  const pending = await prisma.application.findMany({ where: { status: { in: ["PENDING_VERIFICATION", "SUBMITTED"] } } });
  await prisma.$transaction([
    prisma.scoringConfig.updateMany({ where: { isActive: true }, data: { isActive: false } }),
    prisma.scoringConfig.update({ where: { id }, data: { isActive: true } }),
    ...pending.map((a) => {
      const { total, detail } = calculateScore(a, config);
      return prisma.application.update({
        where: { id: a.id },
        data: { autoScore: total, scoreDetail: JSON.stringify(detail), scoringVersion: config.version },
      });
    }),
  ]);
  return { config, recalculated: pending.length };
}
