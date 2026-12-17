import { useNavigate } from 'react-router-dom';
import { Flame, FilePlus2, Search, LogIn } from 'lucide-react';
import { Button } from '../components/ui';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen dreamy-mesh-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 dark:bg-[rgb(18,19,32)]/95 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-xl border border-neutral-200/80 dark:border-[rgba(107,115,255,0.15)]">
        <div className="text-center mb-8 flex flex-col items-center">
          <Flame className="text-indigo-500 mb-3" size={44} />
          <h1 className="text-3xl font-black text-[#111827] dark:text-white tracking-tight">Nyala</h1>
          <p className="text-xs font-semibold text-neutral-400 mt-2 max-w-xs">
            Pengajuan bantuan biaya pendidikan untuk siswa yang membutuhkan.
          </p>
        </div>

        <div className="space-y-3">
          <Button variant="gradient" size="auth" className="w-full rounded-2xl font-black uppercase tracking-[0.15em] gap-3"
            onClick={() => navigate('/ajukan')}>
            <FilePlus2 size={18} /> Ajukan Bantuan
          </Button>
          <Button variant="secondary" size="auth" className="w-full rounded-2xl font-bold gap-3"
            onClick={() => navigate('/cek-status')}>
            <Search size={18} /> Cek Status Pengajuan
          </Button>
        </div>

        <div className="mt-6 pt-6 border-t border-neutral-100 dark:border-white/5 text-center">
          <button onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-500 hover:text-indigo-600 transition-colors">
            <LogIn size={14} /> Login Petugas
          </button>
        </div>
      </div>
    </div>
  );
}
