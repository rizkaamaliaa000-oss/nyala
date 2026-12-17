import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { Button, Input, Modal, Select, Spinner, Table, THead, Th, TBody, Td } from '../components/ui';
import { formatDate } from '../lib/utils';

const ROLES = [
  { value: 'Operator', label: 'Operator' },
  { value: 'Assessor', label: 'Asesor' },
  { value: 'Admin', label: 'Admin' },
];
const empty = { name: '', email: '', password: '', role: '' };

export default function Users() {
  const qc = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState(empty);
  const [error, setError] = React.useState('');

  const { data, isLoading } = useQuery({ queryKey: ['users'], queryFn: () => api.get('/users').then((r) => r.data) });

  const submit = () => {
    if (!f.name.trim() || !f.email.trim() || !f.password || !f.role) return setError('Nama, email, password, dan role wajib diisi.');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Format email tidak valid.');
    if (f.password.length < 8) return setError('Password minimal 8 karakter.');
    setError('');
    save.mutate();
  };

  const save = useMutation({
    mutationFn: () => api.post('/users', f),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setF(empty); setError(''); setOpen(false); },
    onError: (e) => setError(errMsg(e)),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Pengguna</h1>
        <Button onClick={() => setOpen(true)}><Plus size={16} /> Tambah Pengguna</Button>
      </div>

      {isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table>
          <THead><Th>Nama</Th><Th>Email</Th><Th>Role</Th><Th>Dibuat</Th></THead>
          <TBody>
            {data.map((u: any) => (
              <tr key={u.id}>
                <Td className="font-semibold dark:text-white">{u.name}</Td><Td>{u.email}</Td><Td>{u.role}</Td><Td>{formatDate(u.createdAt)}</Td>
              </tr>
            ))}
          </TBody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Tambah Pengguna" size="sm" dismissible={false}
        footer={<>
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Batal</Button>
          <Button size="sm" loading={save.isPending} onClick={submit}>Simpan</Button>
        </>}>
        <div className="space-y-4">
          <Input label="Nama *" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Email *" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="Password * (min. 8 karakter)" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-neutral-600 dark:text-neutral-300">Role *</label>
            <Select value={f.role} onChange={(v) => setF({ ...f, role: v })} placeholder="Pilih role" options={ROLES} />
          </div>
          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        </div>
      </Modal>
    </div>
  );
}
