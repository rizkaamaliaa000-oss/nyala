export const rupiah = (n: number) => 'Rp ' + Number(n).toLocaleString('id-ID');

export const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING_VERIFICATION: { label: 'Menunggu Verifikasi', cls: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300' },
  SUBMITTED: { label: 'Terverifikasi (menunggu penilaian)', cls: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300' },
  RECOMMENDED: { label: 'Direkomendasikan', cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300' },
  NOT_RECOMMENDED: { label: 'Tidak Direkomendasikan', cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300' },
  SURVEYED: { label: 'Sudah Disurvei', cls: 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300' },
  APPROVED: { label: 'Disetujui', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300' },
  INVALID_DATA: { label: 'Data Tidak Valid', cls: 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-300' },
  REJECTED: { label: 'Ditolak', cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300' },
};
export const STATUS_KEYS = Object.keys(STATUS);

export const DOC_LABEL: Record<string, string> = { SKTM: 'SKTM', KK: 'Kartu Keluarga', INCOME_PROOF: 'Bukti Penghasilan' };
export const PURGED = ['REJECTED', 'NOT_RECOMMENDED', 'INVALID_DATA'];
