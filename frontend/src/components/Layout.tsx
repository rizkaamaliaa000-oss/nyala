import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Flame, FileText, SlidersHorizontal, Users, LogOut, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { cn } from '../lib/utils';
import { Button } from './ui';
import api from '../services/api';

const MENU = [
  { to: '/', icon: FileText, label: 'Pengajuan', roles: ['Admin', 'Operator', 'Assessor'] },
  { to: '/scoring', icon: SlidersHorizontal, label: 'Pengaturan Penilaian', roles: ['Admin'] },
  { to: '/users', icon: Users, label: 'Pengguna', roles: ['Admin'] },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const items = MENU.filter((m) => user && m.roles.includes(user.role));

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    logout();
    navigate('/login');
  };

  const link = (m: (typeof MENU)[number], mobile = false) => {
    const active = m.to === '/' ? pathname === '/' || pathname.startsWith('/applications') : pathname === m.to;
    return (
      <Link
        key={m.to}
        to={m.to}
        className={cn(
          'flex items-center gap-3 rounded-2xl border text-[13px] tracking-wide whitespace-nowrap transition-all',
          mobile ? 'px-3 py-2' : 'px-4 py-3',
          active
            ? 'bg-indigo-50/70 border-indigo-100/50 text-indigo-700 dark:bg-white/10 dark:border-white/5 dark:text-white font-semibold'
            : 'border-transparent text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-white/5 font-medium'
        )}
      >
        <m.icon size={18} className={active ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400'} />
        {m.label}
      </Link>
    );
  };

  return (
    <div className="h-screen dreamy-mesh-bg flex overflow-hidden">
      <aside className="hidden lg:flex flex-col glass-sidebar p-6 w-64 h-full shrink-0 z-10">
        <div className="flex items-center gap-3 mb-10 px-2">
          <Flame className="text-indigo-500" size={28} />
          <h1 className="text-sm font-extrabold text-[#111827] dark:text-white uppercase tracking-widest">Nyala</h1>
        </div>
        <nav className="flex-1 space-y-1">{items.map((m) => link(m))}</nav>
        <Button variant="ghost" size="none" onClick={handleLogout}
          className="justify-start gap-4 px-4 py-3 rounded-2xl text-rose-500 dark:text-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/30">
          <LogOut size={18} />
          <span className="text-xs font-bold uppercase tracking-widest">Logout</span>
        </Button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="h-16 bg-white dark:bg-[#0c0a1a] border-b border-slate-200 dark:border-white/5 flex items-center justify-between px-4 sm:px-8 shrink-0">
          <div className="flex items-center gap-2 lg:hidden">
            <Flame className="text-indigo-500" size={22} />
            <span className="font-extrabold text-sm uppercase tracking-widest dark:text-white">Nyala</span>
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-neutral-900 dark:text-white leading-tight">{user?.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">{user?.role}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900">
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="lg:hidden text-rose-500">
              <LogOut size={20} />
            </Button>
          </div>
        </header>

        <nav className="lg:hidden flex gap-2 px-4 py-2 overflow-x-auto bg-white dark:bg-[#0c0a1a] border-b border-slate-200 dark:border-white/5">
          {items.map((m) => link(m, true))}
        </nav>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
