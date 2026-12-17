import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api, { errMsg } from '../services/api';
import { Button, Modal } from './ui';
import { ApplicationFields, buildFormData, validateForm, emptyForm, type FilesState, type FormState } from './ApplicationFields';

export function ApplicationForm({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const qc = useQueryClient();
  const [f, setF] = React.useState<FormState>(emptyForm);
  const [files, setFiles] = React.useState<FilesState>({});
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!open) return;
    setError('');
    setFiles({});
    setF(initial
      ? { ...Object.fromEntries(Object.keys(emptyForm).map((k) => [k, String(initial[k])])) as FormState }
      : emptyForm);
  }, [open, initial]);

  const save = useMutation({
    mutationFn: () => {
      const fd = buildFormData(f, files);
      return initial ? api.put(`/applications/${initial.id}`, fd) : api.post('/applications', fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['apps'] });
      qc.invalidateQueries({ queryKey: ['app'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      onClose();
    },
    onError: (e) => setError(errMsg(e)),
  });

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Koreksi Data Pengajuan' : 'Pengajuan Baru'} size="lg" dismissible={false}
      footer={<>
        <Button variant="secondary" size="sm" onClick={onClose}>Batal</Button>
        <Button size="sm" loading={save.isPending} onClick={() => { const invalid = validateForm(f); if (invalid) return setError(invalid); setError(''); save.mutate(); }}>Simpan</Button>
      </>}>
      <ApplicationFields f={f} setF={setF} files={files} setFiles={setFiles} existing={initial?.documents} />
      {error && <p className="mt-4 text-xs font-semibold text-rose-600">{error}</p>}
    </Modal>
  );
}
