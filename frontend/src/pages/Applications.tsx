import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import { Button, Card, Input, Spinner, Table, THead, Th, TBody, Td } from '../components/ui';
import { ApplicationForm } from '../components/ApplicationForm';
import { useScoringConfig } from '../lib/useScoringConfig';
import { RoleGate } from '../components/RoleGate';
import { StatusBadge } from '../components/StatusBadge';
import { STATUS, STATUS_KEYS, rupiah } from '../lib/format';
import { cn } from '../lib/utils';

export default function Applications() {
  const navigate = useNavigate();
  const [status, setStatus] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState(false);

  const summary = useQuery({ queryKey: ['summary'], queryFn: () => api.get('/applications/summary').then((r) => r.data) });
  const list = useQuery({
    queryKey: ['apps', status, q, page],
    queryFn: () => api.get('/applications', { params: { status: status || undefined, q: q || undefined, page } }).then((r) => r.data),
  });

  const threshold: number | undefined = useScoringConfig().data?.active?.threshold;
  const counts: Record<string, number> = summary.data ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / (list.data?.pageSize ?? 20)));

  const pickStatus = (s: string) => { setStatus(s); setPage(1); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Pengajuan Bantuan</h1>
          <p className="text-sm text-neutral-500">Klik kartu untuk memfilter berdasarkan status.</p>
        </div>
        <RoleGate roles={['Operator', 'Admin']}>
          <Button onClick={() => setOpen(true)}><Plus size={16} /> Pengajuan Baru</Button>
        </RoleGate>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {[{ k: '', label: 'Semua', n: total }, ...STATUS_KEYS.map((k) => ({ k, label: STATUS[k].label, n: counts[k] ?? 0 }))].map((c) => (
          <Card key={c.k} padding={false} onClick={() => pickStatus(c.k)}
            className={cn('p-4 cursor-pointer transition-all hover:border-indigo-300', status === c.k && 'ring-2 ring-indigo-500')}>
            <p className="text-2xl font-black text-neutral-900 dark:text-white">{c.n}</p>
            <p className="text-[11px] font-semibold text-neutral-500">{c.label}</p>
          </Card>
        ))}
      </div>

      <form className="max-w-md" onSubmit={(e) => { e.preventDefault(); setQ(search.trim()); setPage(1); }}>
        <Input icon={Search} placeholder="Cari nama, NIS, atau kode tiket, lalu Enter" value={search} onChange={(e) => setSearch(e.target.value)} />
      </form>

      {list.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : (
        <>
          <Table>
            <THead>
              <Th>NIS</Th><Th>Nama</Th><Th>Kelas</Th><Th>Penghasilan</Th><Th>Skor (ambang {threshold})</Th><Th>Status</Th>
            </THead>
            <TBody>
              {list.data?.data.map((a: any) => (
                <tr key={a.id} onClick={() => navigate(`/applications/${a.id}`)}
                  className="cursor-pointer hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors">
                  <Td className="font-mono">{a.nis}</Td>
                  <Td className="font-semibold dark:text-white">{a.studentName}</Td>
                  <Td>{a.className}</Td>
                  <Td>{rupiah(a.parentIncome)}</Td>
                  <Td>
                    <span className={cn('font-bold', threshold !== undefined && (a.autoScore >= threshold ? 'text-emerald-600' : 'text-amber-600'))}>{a.autoScore}</span>
                  </Td>
                  <Td><StatusBadge status={a.status} /></Td>
                </tr>
              ))}
              {list.data?.data.length === 0 && (
                <tr><Td colSpan={6} className="text-center text-neutral-400 py-10">Belum ada data</Td></tr>
              )}
            </TBody>
          </Table>
          <div className="flex items-center justify-end gap-3 text-xs text-neutral-500">
            <span>Halaman {page} dari {pages} ({list.data?.total} data)</span>
            <Button variant="secondary" size="xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
            <Button variant="secondary" size="xs" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</Button>
          </div>
        </>
      )}

      <ApplicationForm open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
