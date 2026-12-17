import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import Login from './pages/Login';
import Applications from './pages/Applications';
import ApplicationDetail from './pages/ApplicationDetail';
import ScoringSettings from './pages/ScoringSettings';
import Users from './pages/Users';
import StudentForm from './pages/StudentForm';
import Landing from './pages/Landing';
import StatusCheck from './pages/StatusCheck';

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
};

export default function App() {
  const theme = useThemeStore((s) => s.theme);
  const { user } = useAuthStore();

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.setProperty('color-scheme', theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/ajukan" element={<StudentForm />} />
        <Route path="/cek-status" element={<StatusCheck />} />
        <Route path="/" element={user ? <ProtectedRoute><Applications /></ProtectedRoute> : <Landing />} />
        <Route path="/applications/:id" element={<ProtectedRoute><ApplicationDetail /></ProtectedRoute>} />
        <Route path="/scoring" element={<ProtectedRoute allowedRoles={['Admin']}><ScoringSettings /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute allowedRoles={['Admin']}><Users /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
