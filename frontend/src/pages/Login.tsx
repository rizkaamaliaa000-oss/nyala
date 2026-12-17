import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Flame } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import api, { errMsg } from '../services/api';
import { Button, Input } from '../components/ui';

export default function Login() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.status === 401 ? 'Email atau password salah.' : errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/25 to-slate-100 dark:from-[#0b0c16] dark:via-[#0f1020] dark:to-[#090a12] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 dark:bg-[rgb(18,19,32)]/95 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-xl border border-neutral-200/80 dark:border-[rgba(107,115,255,0.15)]">
        <div className="text-center mb-8 flex flex-col items-center">
          <Flame className="text-indigo-500 mb-3" size={40} />
          <h1 className="text-2xl font-black text-[#111827] dark:text-white tracking-tight">Nyala</h1>
          <p className="text-xs font-semibold text-neutral-400 mt-1">Login petugas</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {error && (
            <div className="bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/50 dark:border-rose-900/30 text-rose-600 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs font-semibold">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <Input variant="auth" label="Email *" icon={Mail} type="text" required placeholder="admin@mail.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input variant="auth" label="Password *" icon={Lock} type="password" required placeholder="••••••••"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="gradient" size="auth" disabled={loading}
            className="w-full rounded-2xl font-black uppercase tracking-[0.2em]">
            {loading ? 'Masuk...' : 'Masuk'}
          </Button>
        </form>
        <div className="mt-6 text-center text-xs font-semibold">
          <Link to="/" className="text-indigo-600 hover:underline">Kembali ke beranda</Link>
        </div>
      </div>
    </div>
  );
}
