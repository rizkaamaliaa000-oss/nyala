import React from 'react';
import { useAuthStore } from '../store/authStore';

export function RoleGate({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user } = useAuthStore();

  if (!user || !roles.includes(user.role)) return null;

  return <>{children}</>;
}
