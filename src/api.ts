import { message } from 'antd';

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
export const assetUrl = (u?: string | null) => (!u ? '' : /^https?:/i.test(u) ? u : `${BASE}${u}`);

const KEY = 'cas-admin-auth';
export interface Session { accessToken: string; refreshToken: string; user: AdminUser }
export interface AdminUser {
  id: number; username: string; fullName: string; role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'HANDLER'; mustChangePassword: boolean;
  roleName?: string; perms?: Record<string, string[]>; scope?: 'ALL' | 'HAMLET'; hamletId?: number | null;
}
export const getSession = (): Session | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
export const setSession = (s: Session | null) => (s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY));

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) { super(message); }
}

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  const s = getSession();
  if (!s) return false;
  refreshing ??= fetch(`${BASE}/api/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: s.refreshToken }) })
    .then(async (r) => { if (!r.ok) return false; setSession(await r.json()); return true; })
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData; raw?: boolean } = {}, retry = true): Promise<T> {
  const s = getSession();
  const headers: Record<string, string> = {};
  if (s) headers.Authorization = `Bearer ${s.accessToken}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { method: opts.method ?? 'GET', headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.');
  }
  if (res.status === 401 && retry && s && (await refresh())) return api<T>(path, opts, false);
  if (res.status === 401 && s) { setSession(null); location.assign('/login'); }
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new ApiError(res.status, j.code ?? 'ERROR', j.message ?? 'Có lỗi xảy ra, vui lòng thử lại', j.errors);
  }
  if (opts.raw) return res as unknown as T;
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function download(path: string, filename: string) {
  const res = await api<Response>(path, { raw: true });
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const showError = (e: unknown) => message.error(e instanceof ApiError ? e.message : 'Có lỗi xảy ra, vui lòng thử lại');
