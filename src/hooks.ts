import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useAuth } from './auth';

/** Trạng thái Feature Toggle hiệu lực (từ backend). Chưa tải xong → coi như bật để không nháy menu. */
export function useFeatures() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['features-enabled', user?.id], enabled: !!user && !user.mustChangePassword, queryFn: () => api<{ features: Record<string, boolean> }>('/admin/features/enabled'), staleTime: 10_000 });
  const f = q.data?.features;
  return { ready: !!f, features: f ?? {}, on: (key: string) => (f ? f[key] === true : true) };
}
/** Quyền theo ma trận module × hành động. SUPER_ADMIN luôn có. */
export function useCan() {
  const { user } = useAuth();
  return (module: string, action: 'view' | 'create' | 'edit' | 'approve' | 'export' = 'view') => !!user && (user.role === 'SUPER_ADMIN' || !!user.perms?.[module]?.includes(action));
}
