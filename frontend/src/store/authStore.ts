import { create } from 'zustand';

export type Role = 'Admin' | 'Operator' | 'Assessor';
interface User { id: string; name: string; email: string; role: Role }

interface AuthState {
  user: User | null;
  setAuth: (user: User) => void;
  logout: () => void;
}

const getSafeUser = (): User | null => {
  try {
    const item = localStorage.getItem('auth-user');
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  user: getSafeUser(),
  setAuth: (user) => { localStorage.setItem('auth-user', JSON.stringify(user)); set({ user }); },
  logout: () => { localStorage.removeItem('auth-user'); set({ user: null }); },
}));
