import React from 'react';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { Button, Card } from '../components/ui';
import { ApplicationFields, buildFormData, validateForm, emptyForm, type FilesState, type FormState } from '../components/ApplicationFields';

export default function StudentForm() {
  const [f, setF] = React.useState<FormState>(emptyForm);
  const [files, setFiles] = React.useState<FilesState>({});
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [ticket, setTicket] = React.useState('');

  const submit = async () => {
    const invalid = validateForm(f);
    if (invalid) return setError(invalid);
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/public/applications', buildFormData(f, files));
      setTicket(data.ticketCode);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen dreamy-mesh-bg p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Flame className="text-indigo-500" size={30} />
            <div>
              <h1 className="text-xl font-black text-neutral-900 dark:text-white">Nyala</h1>
              <p className="text-xs font-semibold text-neutral-500">Pengajuan bantuan biaya pendidikan</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xs font-bold text-indigo-600 hover:underline">Kembali ke beranda</Link>
          </div>
        </div>

        {ticket ? (
          <Card className="text-center space-y-4 py-10">
            <p className="text-sm text-neutral-500">Pengajuan terkirim. Simpan kode tiket ini:</p>
            <p className="text-3xl font-black tracking-widest text-indigo-600">{ticket}</p>
            <p className="text-xs text-neutral-500">Gunakan kode tiket dan NIS untuk memantau status pengajuan.</p>
            <Link to="/cek-status" className="text-sm font-bold text-indigo-600 hover:underline">Cek status</Link>
          </Card>
        ) : (
          <Card className="space-y-6">
            <ApplicationFields f={f} setF={setF} files={files} setFiles={setFiles} lockYear />
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end">
              <Button loading={loading} onClick={submit}>Kirim Pengajuan</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
