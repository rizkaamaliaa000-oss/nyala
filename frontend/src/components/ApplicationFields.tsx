import React from 'react';
import { Input, Select } from './ui';
import { MAX_SIZE, prepareFile } from '../lib/files';
import { DOC_LABEL } from '../lib/format';

const now = new Date();
const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

export const emptyForm = {
  academicYear: `${startYear}/${startYear + 1}`, nis: '', studentName: '', className: '', gender: '', address: '',
  parentName: '', parentJob: '', parentIncome: '', dependents: '', houseStatus: '',
};
export type FormState = typeof emptyForm;
export type FilesState = { sktm?: File; kk?: File; incomeProof?: File };

export function buildFormData(f: FormState, files: FilesState) {
  const fd = new FormData();
  Object.entries(f).forEach(([k, v]) => fd.append(k, String(v)));
  Object.entries(files).forEach(([k, v]) => v && fd.append(k, v));
  return fd;
}

const REQUIRED: { key: keyof FormState; label: string }[] = [
  { key: 'academicYear', label: 'Tahun Ajaran' }, { key: 'nis', label: 'NIS' }, { key: 'studentName', label: 'Nama Siswa' },
  { key: 'className', label: 'Kelas' }, { key: 'gender', label: 'Jenis Kelamin' }, { key: 'address', label: 'Alamat' },
  { key: 'parentName', label: 'Nama Orang Tua/Wali' }, { key: 'parentJob', label: 'Pekerjaan Orang Tua' },
  { key: 'parentIncome', label: 'Penghasilan per Bulan' }, { key: 'dependents', label: 'Jumlah Tanggungan' },
  { key: 'houseStatus', label: 'Status Rumah' },
];

// Validasi sisi klien (server tetap memvalidasi ulang). Mengembalikan pesan error pertama, atau null bila valid.
export function validateForm(f: FormState): string | null {
  const empty = REQUIRED.filter(({ key }) => !String(f[key]).trim()).map((r) => r.label);
  if (empty.length) return `Lengkapi dulu: ${empty.join(', ')}.`;
  if (!/^\d{4}\s*[/-]\s*\d{4}$/.test(f.academicYear.trim())) return 'Tahun Ajaran harus berformat 2026/2027.';
  const income = Number(f.parentIncome);
  const dependents = Number(f.dependents);
  if (!Number.isInteger(income) || income < 0) return 'Penghasilan harus berupa angka bulat, 0 atau lebih.';
  if (!Number.isInteger(dependents) || dependents < 0) return 'Jumlah tanggungan harus berupa angka bulat, 0 atau lebih.';
  return null;
}

const DOCS: { key: keyof FilesState; type: string }[] = [
  { key: 'sktm', type: 'SKTM' },
  { key: 'kk', type: 'KK' },
  { key: 'incomeProof', type: 'INCOME_PROOF' },
];

export function ApplicationFields({ f, setF, files, setFiles, existing = [], lockYear = false }: {
  f: FormState; setF: (f: FormState) => void; files: FilesState; setFiles: (f: FilesState) => void; existing?: any[]; lockYear?: boolean;
}) {
  const [fileError, setFileError] = React.useState('');
  const set = (k: string, v: string) => setF({ ...f, [k]: v });

  const text = (k: keyof FormState, label: string, type = 'text', extra: Record<string, any> = {}) => (
    <Input label={`${label} *`} type={type} value={f[k]} onChange={(e) => set(k, e.target.value)} {...extra} />
  );

  const pick = async (key: keyof FilesState, file?: File) => {
    setFileError('');
    if (!file) return;
    const ready = await prepareFile(file);
    if (ready.size > MAX_SIZE) return setFileError(`${file.name}: ukuran maksimal 2 MB`);
    setFiles({ ...files, [key]: ready });
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {text('academicYear', 'Tahun Ajaran', 'text', lockYear ? { disabled: true } : { placeholder: '2026/2027' })}
      {text('nis', 'NIS')}
      {text('studentName', 'Nama Siswa')}
      {text('className', 'Kelas')}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-neutral-600 dark:text-neutral-300">Jenis Kelamin *</label>
        <Select value={f.gender} onChange={(v) => set('gender', v)} placeholder="Pilih"
          options={[{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }]} />
      </div>
      {text('address', 'Alamat')}
      {text('parentName', 'Nama Orang Tua/Wali')}
      {text('parentJob', 'Pekerjaan Orang Tua')}
      {text('parentIncome', 'Penghasilan per Bulan (Rp)', 'number', { min: 0 })}
      {text('dependents', 'Jumlah Tanggungan', 'number', { min: 0 })}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-neutral-600 dark:text-neutral-300">Status Rumah *</label>
        <Select value={f.houseStatus} onChange={(v) => set('houseStatus', v)} placeholder="Pilih"
          options={['Milik', 'Sewa', 'Menumpang'].map((v) => ({ value: v, label: v }))} />
      </div>

      <p className="sm:col-span-2 text-xs text-neutral-500">Kolom bertanda * wajib diisi.</p>

      <div className="sm:col-span-2 space-y-3">
        <p className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
          Dokumen Pendukung (opsional, tetapi memengaruhi skor kelengkapan dokumen. JPG, PNG, atau PDF, maks 2 MB. Gambar otomatis dikecilkan)
        </p>
        {DOCS.map(({ key, type }) => {
          const old = existing.find((d) => d.type === type);
          return (
            <div key={key} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="w-40 font-medium dark:text-neutral-200">{DOC_LABEL[type]}</span>
              <input type="file" accept="image/jpeg,image/png,application/pdf" className="text-xs dark:text-neutral-300"
                onChange={(e) => pick(key, e.target.files?.[0])} />
              {!files[key] && old && <span className="text-xs text-neutral-400">Sudah ada: {old.fileName} (unggah lagi untuk mengganti)</span>}
              {files[key] && <span className="text-xs text-emerald-600">{files[key]!.name} ({Math.round(files[key]!.size / 1024)} KB)</span>}
            </div>
          );
        })}
        {fileError && <p className="text-xs font-semibold text-rose-600">{fileError}</p>}
      </div>
    </div>
  );
}
