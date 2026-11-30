import { createContext, useContext, useState, type ReactNode } from 'react';
import { api, getSession, setSession, type AdminUser, type Session } from './api';

interface Ctx { user: AdminUser | null; login: (u: string, p: string) => Promise<AdminUser>; logout: () => Promise<void>; setUser: (s: Session) => void }
const AuthCtx = createContext<Ctx>(null as never);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setU] = useState<AdminUser | null>(getSession()?.user ?? null);
  const value: Ctx = {
    user,
    async login(username, password) {
      const s = await api<Session>('/auth/login', { method: 'POST', body: { username, password } });
      setSession(s); setU(s.user); return s.user;
    },
    async logout() { try { await api('/auth/logout', { method: 'POST' }); } catch { /* bỏ qua */ } setSession(null); setU(null); },
    setUser(s) { setSession(s); setU(s.user); },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
