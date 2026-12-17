import React from 'react';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { Button, Card, Input } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate } from '../lib/utils';

export default function StatusCheck() {
  const [ticketCode, setTicketCode] = React.useState('');
  const [nis, setNis] = React.useState('');
  const [result, setResult] = React.useState<any>(null);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    if (!ticketCode.trim() || !nis.trim()) return setError('Kode tiket dan NIS wajib diisi.');
    setError(''); setLoading(true);
    try {
      setResult((await api.post('/public/status', { ticketCode, nis })).data);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen dreamy-mesh-bg p-4 sm:p-8">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Flame className="text-indigo-500" size={30} />
          <h1 className="text-xl font-black text-neutral-900 dark:text-white">Cek Status Pengajuan</h1>
        </div>
        <Card>
          <form onSubmit={check} className="space-y-4">
            <Input label="Kode Tiket *" placeholder="NYL-XXXXXX" value={ticketCode} onChange={(e) => setTicketCode(e.target.value)} />
            <Input label="NIS *" value={nis} onChange={(e) => setNis(e.target.value)} />
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <Button type="submit" loading={loading} className="w-full">Cek Status</Button>
          </form>
        </Card>

        {result && (
          <Card className="space-y-3">
            <p className="font-bold dark:text-white">{result.studentName}</p>
            <StatusBadge status={result.status} />
            <p className="text-xs text-neutral-500">Diajukan {formatDate(result.createdAt)}, diperbarui {formatDate(result.updatedAt)}</p>
            {result.status === 'INVALID_DATA' && (
              <div className="text-sm space-y-1">
                <p className="dark:text-neutral-200">Catatan petugas: {result.invalidNote}</p>
                <p className="font-semibold text-neutral-700 dark:text-neutral-300">
                  {result.canResubmit ? 'Kamu boleh mengajukan ulang dengan data yang sudah diperbaiki.' : 'Pengajuan ulang tidak dimungkinkan.'}
                </p>
                {result.canResubmit && <Link to="/ajukan" className="font-bold text-indigo-600 hover:underline">Ajukan ulang</Link>}
              </div>
            )}
          </Card>
        )}
        <Link to="/" className="block text-center text-xs font-semibold text-neutral-500 hover:underline">Kembali ke beranda</Link>
      </div>
    </div>
  );
}
