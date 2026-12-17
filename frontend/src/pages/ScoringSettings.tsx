import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api, { errMsg } from '../services/api';
import { Button, Card, Input, Spinner, Table, THead, Th, TBody, Td } from '../components/ui';
import { useScoringConfig } from '../lib/useScoringConfig';
import { formatDate } from '../lib/utils';

const FIELDS = [
  { k: 'wIncome', label: 'Bobot Penghasilan' },
  { k: 'wDependents', label: 'Bobot Tanggungan' },
  { k: 'wHouse', label: 'Bobot Status Rumah' },
  { k: 'wDocuments', label: 'Bobot Dokumen' },
  { k: 'threshold', label: 'Ambang Skor Rekomendasi' },
  { k: 'surveyApprove', label: 'Auto-Setuju: Nilai Survei ≥' },
  { k: 'surveyReject', label: 'Auto-Tolak: Nilai Survei <' },
] as const;

export default function ScoringSettings() {
  const qc = useQueryClient();
  const [f, setF] = React.useState<Record<string, string>>({});
  const [note, setNote] = React.useState('');
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  const { data, isLoading } = useScoringConfig();

  React.useEffect(() => {
    if (data?.active) setF(Object.fromEntries(FIELDS.map(({ k }) => [k, String(data.active[k])])));
  }, [data]);

  const done = (r: any, text: string) => {
    setNote('');
    setMsg({ ok: true, text: `${text} ${r.data.recalculated} pengajuan yang belum dinilai asesor dihitung ulang.` });
    qc.invalidateQueries({ queryKey: ['scoring'] });
    qc.invalidateQueries({ queryKey: ['apps'] });
    qc.invalidateQueries({ queryKey: ['app'] });
  };

  const save = useMutation({
    mutationFn: () => api.post('/scoring/config', { ...Object.fromEntries(FIELDS.map(({ k }) => [k, Number(f[k])])), note }),
    onSuccess: (r) => done(r, r.data.reused
      ? `Sama dengan v${r.data.config.version}, v${r.data.config.version} diaktifkan.`
      : `Tersimpan sebagai v${r.data.config.version} dan diaktifkan.`),
    onError: (e) => setMsg({ ok: false, text: errMsg(e) }),
  });

  const activate = useMutation({
    mutationFn: (id: string) => api.post(`/scoring/config/${id}/activate`),
    onSuccess: (r) => done(r, `v${r.data.config.version} diaktifkan.`),
    onError: (e) => setMsg({ ok: false, text: errMsg(e) }),
  });

  if (isLoading || !data) return <div className="flex justify-center py-16"><Spinner /></div>;

  const sum = ['wIncome', 'wDependents', 'wHouse', 'wDocuments'].reduce((s, k) => s + (Number(f[k]) || 0), 0);
  const badRange = FIELDS.some(({ k }) => f[k] === undefined || f[k] === '' || !Number.isInteger(Number(f[k])) || Number(f[k]) < 0 || Number(f[k]) > 100);
  const badSurvey = Number(f.surveyReject) >= Number(f.surveyApprove);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Pengaturan Penilaian</h1>
        <p className="text-sm text-neutral-500">
          Versi aktif: v{data.active?.version}. Parameter yang sama dengan versi lama hanya mengaktifkan versi itu. Pindah versi menghitung ulang hanya pengajuan yang belum dinilai asesor (Menunggu Verifikasi dan Terverifikasi).
        </p>
      </div>

      <Card className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FIELDS.map(({ k, label }) => (
            <Input key={k} label={`${label} *`} type="number" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          ))}
        </div>
        <Input label="Catatan Perubahan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex items-center gap-4 flex-wrap">
          <Button size="sm" loading={save.isPending} disabled={sum !== 100 || badSurvey || badRange} onClick={() => save.mutate()}>Simpan</Button>
          <span className={sum === 100 ? 'text-xs font-bold text-emerald-600' : 'text-xs font-bold text-rose-600'}>Total bobot: {sum} / 100</span>
          {badRange && <span className="text-xs font-bold text-rose-600">Semua kolom wajib diisi dengan bilangan bulat 0-100</span>}
          {badSurvey && <span className="text-xs font-bold text-rose-600">Ambang auto-tolak harus lebih kecil dari auto-setuju</span>}
        </div>
        {msg && <p className={msg.ok ? 'text-xs font-semibold text-emerald-600' : 'text-xs font-semibold text-rose-600'}>{msg.text}</p>}
      </Card>

      <div>
        <h2 className="font-bold mb-3 dark:text-white">Riwayat Versi</h2>
        <Table>
          <THead>
            <Th>Versi</Th><Th>Penghasilan</Th><Th>Tanggungan</Th><Th>Rumah</Th><Th>Dokumen</Th><Th>Ambang</Th>
            <Th>Auto-Setuju</Th><Th>Auto-Tolak</Th><Th>Catatan</Th><Th>Oleh</Th><Th>Tanggal</Th><Th>Aksi</Th>
          </THead>
          <TBody>
            {data.history.map((h: any) => {
              const isActive = h.id === data.active?.id;
              return (
                <tr key={h.id}>
                  <Td className="font-bold">v{h.version}{isActive && <span className="ml-2 text-[10px] text-emerald-600 uppercase">aktif</span>}</Td>
                  <Td>{h.wIncome}</Td><Td>{h.wDependents}</Td><Td>{h.wHouse}</Td><Td>{h.wDocuments}</Td><Td>{h.threshold}</Td>
                  <Td>{h.surveyApprove}</Td><Td>{h.surveyReject}</Td>
                  <Td>{h.note ?? '-'}</Td><Td>{h.createdBy.name}</Td><Td>{formatDate(h.createdAt)}</Td>
                  <Td>
                    {!isActive && (
                      <Button variant="secondary" size="xs" loading={activate.isPending && activate.variables === h.id} onClick={() => activate.mutate(h.id)}>
                        Jadikan Aktif
                      </Button>
                    )}
                  </Td>
                </tr>
              );
            })}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
