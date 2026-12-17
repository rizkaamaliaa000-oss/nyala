import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { Button, Card, Input, Spinner } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationForm } from '../components/ApplicationForm';
import { useScoringConfig } from '../lib/useScoringConfig';
import { useAuthStore } from '../store/authStore';
import { formatDate } from '../lib/utils';
import { rupiah, DOC_LABEL, PURGED, STATUS } from '../lib/format';

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 py-2 border-b border-neutral-100 dark:border-neutral-800 text-sm">
    <span className="text-neutral-500">{label}</span>
    <span className="font-semibold text-neutral-900 dark:text-white text-right">{children}</span>
  </div>
);

const CORRECTION_LABEL: Record<string, string> = { ROLLBACK: 'Dimundurkan', REOPEN_NIS: 'NIS dibuka', CLOSE_NIS: 'NIS ditutup kembali' };

export default function ApplicationDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const cfg = useScoringConfig().data?.active;

  const [note, setNote] = React.useState('');
  const [score, setScore] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [invalidNote, setInvalidNote] = React.useState('');
  const [resubmit, setResubmit] = React.useState(true);
  const [showInvalid, setShowInvalid] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [error, setError] = React.useState('');

  const { data: a, isLoading } = useQuery({ queryKey: ['app', id], queryFn: () => api.get(`/applications/${id}`).then((r) => r.data) });

  const act = useMutation({
    mutationFn: ({ path, body }: { path: string; body: any }) => api.patch(`/applications/${id}/${path}`, body),
    onSuccess: () => {
      setNote(''); setScore(''); setReason(''); setInvalidNote(''); setShowInvalid(false); setError('');
      qc.invalidateQueries({ queryKey: ['app', id] });
      qc.invalidateQueries({ queryKey: ['apps'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
    },
    onError: (e) => setError(errMsg(e)),
  });

  const run = (path: string, body: any, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    act.mutate({ path, body });
  };

  const openDoc = async (docId: string) => {
    const w = window.open('', '_blank');
    try {
      const r = await api.get(`/applications/doc/${docId}`, { responseType: 'blob' });
      if (w) w.location.href = URL.createObjectURL(r.data);
    } catch {
      w?.close();
      setError('Gagal membuka dokumen');
    }
  };

  if (isLoading || !a) return <div className="flex justify-center py-16"><Spinner /></div>;

  const detail = JSON.parse(a.scoreDetail);
  const isOperator = role === 'Operator' || role === 'Admin';
  const isAssessor = role === 'Assessor' || role === 'Admin';
  const isAdmin = role === 'Admin';
  const early = a.status === 'PENDING_VERIFICATION' || a.status === 'SUBMITTED';
  const yn = (v: boolean) => (v ? 'Ada' : 'Tidak ada');
  const busy = act.isPending;
  const scoreNum = Number(score);
  const scoreValid = score.trim() !== '' && Number.isInteger(scoreNum) && scoreNum >= 0 && scoreNum <= 100;

  const noteInput = <Input label="Catatan" value={note} onChange={(e) => setNote(e.target.value)} />;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-500 hover:text-indigo-600">
        <ArrowLeft size={16} /> Kembali
      </Link>
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">{a.studentName}</h1>
        <StatusBadge status={a.status} />
        {early && isOperator && <Button variant="secondary" size="xs" onClick={() => setEditing(true)}>Koreksi Data</Button>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <h2 className="font-bold mb-2 dark:text-white">Data Siswa & Keluarga</h2>
            <Row label="Kode Tiket">{a.ticketCode ?? '-'}</Row>
            <Row label="Sumber">{a.source === 'STUDENT' ? 'Diajukan siswa' : 'Input operator'}</Row>
            <Row label="NIS">{a.nis}</Row>
            <Row label="Kelas">{a.className}</Row>
            <Row label="Jenis Kelamin">{a.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</Row>
            <Row label="Alamat">{a.address}</Row>
            <Row label="Orang Tua/Wali">{a.parentName} ({a.parentJob})</Row>
            <Row label="Penghasilan per Bulan">{rupiah(a.parentIncome)}</Row>
            <Row label="Tanggungan">{a.dependents} orang</Row>
            <Row label="Status Rumah">{a.houseStatus}</Row>
            <Row label="Tahun Ajaran">{a.academicYear}</Row>
          </Card>

          <Card>
            <h2 className="font-bold mb-2 dark:text-white">Dokumen</h2>
            {a.documents.length > 0 ? (
              a.documents.map((d: any) => (
                <div key={d.id} className="flex items-center justify-between gap-4 py-2 border-b border-neutral-100 dark:border-neutral-800 text-sm">
                  <div>
                    <p className="font-semibold dark:text-white">{DOC_LABEL[d.type]}</p>
                    <p className="text-xs text-neutral-500">{d.fileName} ({Math.round(d.size / 1024)} KB)</p>
                  </div>
                  <Button variant="secondary" size="xs" onClick={() => openDoc(d.id)}>Lihat</Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-neutral-500">
                {PURGED.includes(a.status)
                  ? 'Dokumen telah dihapus (pengajuan tidak dilanjutkan). Riwayat tetap tersimpan.'
                  : 'Tidak ada dokumen yang diunggah.'}
              </p>
            )}
            {PURGED.includes(a.status) && (
              <p className="text-xs text-neutral-400 mt-2">
                Saat diajukan: SKTM {yn(a.hasSktm)}, KK {yn(a.hasKk)}, bukti penghasilan {yn(a.hasIncomeProof)}.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="font-bold mb-2 dark:text-white">Skor Otomatis <span className="text-xs font-semibold text-neutral-400">(bobot v{a.scoringVersion})</span></h2>
            <Row label="Penghasilan">{detail.income}</Row>
            <Row label="Tanggungan">{detail.dependents}</Row>
            <Row label="Status Rumah">{detail.house}</Row>
            <Row label="Dokumen">{detail.documents}</Row>
            <Row label="Total"><span className="text-lg text-indigo-600">{a.autoScore}</span></Row>
            {cfg && (
              <Row label="Saran">
                {a.autoScore >= cfg.threshold
                  ? <span className="text-emerald-600">Disarankan lanjut survei (ambang {cfg.threshold})</span>
                  : <span className="text-amber-600">Di bawah ambang {cfg.threshold}</span>}
              </Row>
            )}
          </Card>

          <Card>
            <h2 className="font-bold mb-2 dark:text-white">Riwayat Proses</h2>
            <Row label="Diinput oleh">{a.createdBy?.name ?? 'Siswa (mandiri)'} ({formatDate(a.createdAt)})</Row>
            {a.status === 'INVALID_DATA' && <Row label="Data tidak valid">{a.invalidNote} ({a.canResubmit ? 'boleh diajukan ulang' : 'tidak boleh diajukan ulang'})</Row>}
            {a.assessedAt && <Row label="Penilaian asesor">{a.assessor?.name} ({formatDate(a.assessedAt)})</Row>}
            {a.assessorNote && <Row label="Catatan asesor">{a.assessorNote}</Row>}
            {a.surveyedAt && <Row label="Nilai survei">{a.surveyScore} ({formatDate(a.surveyedAt)})</Row>}
            {a.surveyNote && <Row label="Catatan survei">{a.surveyNote}</Row>}
            {a.decidedAt && <Row label="Keputusan">{a.decidedBy?.name ?? 'Sistem (otomatis)'} ({formatDate(a.decidedAt)})</Row>}
            {a.decisionNote && <Row label="Catatan keputusan">{a.decisionNote}</Row>}
            {a.nisReopened && <Row label="NIS">Dibuka Admin untuk pengajuan ulang</Row>}
          </Card>

          {a.status === 'PENDING_VERIFICATION' && isOperator && (
            <Card className="space-y-3">
              <h2 className="font-bold dark:text-white">Verifikasi Operator</h2>
              <p className="text-xs text-neutral-500">Cocokkan data dengan dokumen. Koreksi data kalau perlu, lalu verifikasi.</p>
              <Button size="sm" loading={busy} onClick={() => run('verify', {})}>Verifikasi</Button>
            </Card>
          )}

          {a.status === 'SUBMITTED' && isAssessor && (
            <Card className="space-y-4">
              <h2 className="font-bold dark:text-white">Penilaian Asesor</h2>
              {noteInput}
              <div className="flex gap-3 flex-wrap">
                <Button variant="success" size="sm" loading={busy} onClick={() => run('assess', { recommended: true, note })}>Rekomendasikan</Button>
                <Button variant="danger" size="sm" loading={busy}
                  onClick={() => run('assess', { recommended: false, note }, 'Tidak direkomendasikan bersifat final dan dokumen akan dihapus. Lanjutkan?')}>
                  Tidak Direkomendasikan
                </Button>
              </div>
            </Card>
          )}

          {a.status === 'RECOMMENDED' && isAssessor && (
            <Card className="space-y-4">
              <h2 className="font-bold dark:text-white">Hasil Survei Rumah</h2>
              {cfg && (
                <p className="text-xs text-neutral-500">
                  Nilai ≥ {cfg.surveyApprove} disetujui otomatis, nilai &lt; {cfg.surveyReject} ditolak otomatis (dokumen dihapus), di antaranya menunggu keputusan Admin.
                </p>
              )}
              <Input label="Nilai Survei (0-100) *" type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} />
              {noteInput}
              <div className="flex gap-3 flex-wrap">
                <Button size="sm" loading={busy} disabled={!scoreValid} onClick={() => run('survey', { score: Number(score), note })}>Simpan Hasil Survei</Button>
                <Button variant="secondary" size="sm" loading={busy} onClick={() => run('cancel-assess', {})}>Batalkan Rekomendasi</Button>
              </div>
            </Card>
          )}

          {a.status === 'SURVEYED' && isAdmin && (
            <Card className="space-y-4">
              <h2 className="font-bold dark:text-white">Keputusan Akhir</h2>
              {noteInput}
              <div className="flex gap-3">
                <Button variant="success" size="sm" loading={busy} onClick={() => run('decide', { approved: true, note })}>Setujui</Button>
                <Button variant="danger" size="sm" loading={busy}
                  onClick={() => run('decide', { approved: false, note }, 'Penolakan bersifat final dan dokumen akan dihapus. Lanjutkan?')}>
                  Tolak
                </Button>
              </div>
            </Card>
          )}

          {early && (
            <Card className="space-y-3">
              {!showInvalid ? (
                <Button variant="secondary" size="sm" onClick={() => setShowInvalid(true)}>Tandai Data Tidak Valid</Button>
              ) : (
                <>
                  <h2 className="font-bold dark:text-white">Data Tidak Valid</h2>
                  <Input label="Catatan untuk siswa *" value={invalidNote} onChange={(e) => setInvalidNote(e.target.value)} />
                  <label className="flex items-center gap-2 text-sm font-medium dark:text-neutral-200 cursor-pointer">
                    <input type="checkbox" checked={resubmit} onChange={(e) => setResubmit(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                    Boleh mengajukan ulang
                  </label>
                  <div className="flex gap-3">
                    <Button variant="danger" size="sm" loading={busy} disabled={!invalidNote.trim()}
                      onClick={() => run('invalid', { note: invalidNote, canResubmit: resubmit }, 'Dokumen akan dihapus. Lanjutkan?')}>
                      Tandai Tidak Valid
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setShowInvalid(false)}>Batal</Button>
                  </div>
                </>
              )}
            </Card>
          )}

          {isAdmin && (['APPROVED', 'SURVEYED', 'RECOMMENDED'].includes(a.status) || PURGED.includes(a.status)) && (
            <Card className="space-y-3">
              <h2 className="font-bold dark:text-white">Koreksi Admin</h2>
              <Input label="Alasan *" value={reason} onChange={(e) => setReason(e.target.value)} />
              {['APPROVED', 'SURVEYED', 'RECOMMENDED'].includes(a.status) && (
                <Button variant="secondary" size="sm" loading={busy} disabled={!reason.trim()}
                  onClick={() => run('rollback', { reason }, `Mundurkan status ke tahap sebelumnya? Data tahap ini akan dihapus.`)}>
                  Mundurkan Satu Tahap
                </Button>
              )}
              {PURGED.includes(a.status) && (
                <>
                  <p className="text-xs text-neutral-500">
                    Dokumen sudah dihapus dan tidak bisa dikembalikan. Membuka NIS memungkinkan siswa atau operator membuat pengajuan baru.
                  </p>
                  <Button variant="secondary" size="sm" loading={busy} disabled={!reason.trim()}
                    onClick={() => run('nis-reopen', { open: !a.nisReopened, reason })}>
                    {a.nisReopened ? 'Tutup NIS Kembali' : 'Buka NIS untuk Pengajuan Ulang'}
                  </Button>
                </>
              )}
            </Card>
          )}

          {a.corrections.length > 0 && (
            <Card>
              <h2 className="font-bold mb-2 dark:text-white">Riwayat Koreksi</h2>
              {a.corrections.map((c: any) => (
                <Row key={c.id} label={`${CORRECTION_LABEL[c.action]} (${formatDate(c.createdAt)})`}>
                  {c.toStatus ? `${STATUS[c.fromStatus]?.label} → ${STATUS[c.toStatus]?.label}. ` : ''}{c.reason} (oleh {c.by.name})
                </Row>
              ))}
            </Card>
          )}

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        </div>
      </div>
      <ApplicationForm open={editing} onClose={() => setEditing(false)} initial={a} />
    </div>
  );
}
