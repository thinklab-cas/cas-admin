import { DownloadOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERM_ACTIONS, PERM_ACTION_LABEL } from '@cas/shared';
import { Alert, Button, Checkbox, Drawer, Form, Input, Radio, Select, Space, Switch, Table, Tabs, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { api, download, showError } from '../api';
import { useAuth } from '../auth';
import { Box, Pill } from '../components/charts';
import { CrudPage } from '../components/CrudPage';
import { useCan } from '../hooks';

// ---------------- Người dân (tính năng cũ, đang bật lại) ----------------
export function Citizens() {
  const [page, setPage] = useState(1); const [q, setQ] = useState('');
  const can = useCan();
  const qs = `page=${page}&pageSize=20${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const list = useQuery({ queryKey: ['citizens', qs], queryFn: () => api<any>(`/admin/citizens?${qs}`) });
  return (
    <div>
      <div className="page-head"><span />{can('citizens', 'export') ? <Button icon={<DownloadOutlined />} onClick={() => download(`/admin/citizens/export.xlsx?${qs}`, 'nguoi-dan.xlsx').catch(showError)}>Xuất Excel</Button> : null}</div>
      <p className="hint">SĐT và CCCD luôn được che. Mọi lần xuất đều được ghi nhật ký.</p>
      <Input.Search allowClear placeholder="Tìm theo tên hoặc số điện thoại" style={{ width: 280, marginBottom: 12 }} onSearch={(v) => { setQ(v); setPage(1); }} />
      <Table<any> rowKey="id" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} pagination={{ current: page, pageSize: 20, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        columns={[{ title: 'Họ và tên', render: (_, r) => r.fullName || <span className="hint">{r.zaloName || '(chưa đặt tên)'}</span> }, { title: 'Điện thoại', dataIndex: 'phone' }, { title: 'CCCD', dataIndex: 'nationalId' }, { title: 'Tổ dân phố', dataIndex: 'hamlet' }, { title: 'Ngày đăng ký', dataIndex: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') }]} />
    </div>
  );
}

// ---------------- Tài khoản & phân quyền ----------------
export function Accounts() {
  return (
    <Tabs items={[
      { key: 'roles', label: 'Vai trò & ma trận quyền', children: <Roles /> },
      { key: 'users', label: 'Tài khoản', children: <Users /> },
    ]} />
  );
}

function Roles() {
  const qc = useQueryClient();
  const can = useCan();
  const q = useQuery({ queryKey: ['roles'], queryFn: () => api<any>('/admin/roles') });
  const [sel, setSel] = useState<number | null>(null);
  const [perms, setPerms] = useState<Record<string, string[]> | null>(null);
  const [create, setCreate] = useState(false);
  const [form] = Form.useForm();
  const roles = q.data?.items ?? [];
  const cur = roles.find((r: any) => r.id === (sel ?? roles[0]?.id));
  const P = perms ?? cur?.permissions ?? {};
  const save = useMutation({ mutationFn: () => api(`/admin/roles/${cur.id}`, { method: 'PUT', body: { name: cur.name, description: cur.description, scope: cur.scope, permissions: P } }), onSuccess: () => { message.success('Đã lưu phân quyền'); setPerms(null); qc.invalidateQueries({ queryKey: ['roles'] }); }, onError: showError });
  const add = useMutation({ mutationFn: (v: any) => api('/admin/roles', { method: 'POST', body: { ...v, permissions: { dashboard: ['view'] } } }), onSuccess: (r: any) => { message.success('Đã thêm vai trò'); setCreate(false); form.resetFields(); setSel(r.id); qc.invalidateQueries({ queryKey: ['roles'] }); }, onError: showError });
  const del = useMutation({ mutationFn: () => api(`/admin/roles/${cur.id}`, { method: 'DELETE' }), onSuccess: () => { message.success('Đã xóa vai trò'); setSel(null); qc.invalidateQueries({ queryKey: ['roles'] }); }, onError: showError });
  const editable = can('accounts', 'edit');
  const toggle = (m: string, a: string, on: boolean) => { const cp: Record<string, string[]> = { ...P }; const set = new Set(cp[m] ?? []); on ? set.add(a) : set.delete(a); cp[m] = [...set]; setPerms(cp); };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 14, alignItems: 'start' }}>
      <Box title="Vai trò" action={can('accounts', 'create') ? <Button size="small" onClick={() => setCreate(true)}>+ Thêm</Button> : null}>
        {roles.map((r: any) => <div key={r.id} className="alert-card" style={{ borderColor: r.id === cur?.id ? 'var(--red)' : undefined, background: r.id === cur?.id ? '#FFF6F5' : undefined }} onClick={() => { setSel(r.id); setPerms(null); }}><div style={{ flex: 1 }}><b>{r.name}</b><small>{r.users} tài khoản · {r.system ? 'Hệ thống' : 'Tùy chỉnh'}{r.scope === 'HAMLET' ? ' · phạm vi tổ' : ''}</small></div></div>)}
      </Box>
      {cur ? (
        <Box title={`Ma trận quyền: ${cur.name}`} sub={cur.description || 'Quyền cuối cùng theo vai trò được gán cho tài khoản'} action={editable ? <Space>{!cur.system ? <Button size="small" danger onClick={() => del.mutate()}>Xóa vai trò</Button> : null}<Button size="small" type="primary" disabled={!perms} loading={save.isPending} onClick={() => save.mutate()}>Lưu thay đổi</Button></Space> : null}>
          <Table size="small" pagination={false} rowKey="key" dataSource={q.data.modules} scroll={{ x: 'max-content' }}
            columns={[{ title: 'Module', dataIndex: 'label', render: (v, m: any) => <span>{v} <span className="hint" style={{ margin: 0 }}>· {m.group}</span></span> },
              ...PERM_ACTIONS.map((a) => ({ title: PERM_ACTION_LABEL[a], align: 'center' as const, render: (_: any, m: any) => <Checkbox checked={(P[m.key] ?? []).includes(a)} disabled={!editable} onChange={(e) => toggle(m.key, a, e.target.checked)} /> }))]} />
          <p className="hint" style={{ marginTop: 10 }}>Quyền “Xuất dữ liệu” chỉ nên cấp cho vai trò cần thiết; mỗi lần xuất được ghi vào Lịch sử hoạt động. Không thể cấp quyền mà chính bạn không có. Tính năng tắt ở “Quản lý tính năng” sẽ không dùng được dù có quyền.</p>
        </Box>) : null}
      <Drawer open={create} onClose={() => setCreate(false)} title="Thêm vai trò" width={420} footer={<Space style={{ float: 'right' }}><Button onClick={() => setCreate(false)}>Hủy</Button><Button type="primary" loading={add.isPending} onClick={() => form.validateFields().then((v) => add.mutate(v))}>Thêm</Button></Space>}>
        <Form form={form} layout="vertical" initialValues={{ scope: 'ALL' }}>
          <Form.Item name="name" label="Tên vai trò" rules={[{ required: true, message: 'Nhập tên vai trò' }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input /></Form.Item>
          <Form.Item name="scope" label="Phạm vi dữ liệu"><Radio.Group options={[{ value: 'ALL', label: 'Toàn phường' }, { value: 'HAMLET', label: 'Chỉ tổ dân phố của tài khoản' }]} /></Form.Item>
          <p className="hint">Sau khi thêm, chọn vai trò ở danh sách bên trái để tích các quyền.</p>
        </Form>
      </Drawer>
    </div>
  );
}

function Users() {
  const { user } = useAuth();
  const roles = useQuery({ queryKey: ['roles'], queryFn: () => api<any>('/admin/roles') });
  const hams = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })) });
  return (
    <CrudPage resource="users" title="Tài khoản quản trị" searchable={false} canDelete modalWidth={560}
      hint="Mỗi cán bộ một tài khoản riêng. Tài khoản mới phải đổi mật khẩu ở lần đăng nhập đầu. “Xóa” = vô hiệu hóa (vẫn giữ nhật ký). Vai trò “phạm vi tổ” cần chọn tổ dân phố."
      beforeSubmit={(v) => { const { id, createdAt, lastLoginAt, mustChangePassword, roleDef, hamlet, role, ...rest } = v; if (id) delete (rest as any).username; return { ...rest, ...(user?.role === 'SUPER_ADMIN' && role === 'SUPER_ADMIN' ? { role } : {}), password: rest.password || undefined }; }}
      fields={[
        { name: 'username', label: 'Tên đăng nhập', required: true, help: 'Chữ thường, số, dấu . _ -  (không đổi được sau khi tạo)' },
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'roleDefId', label: 'Vai trò', type: 'select', required: true, options: (roles.data?.items ?? []).map((r: any) => ({ value: r.id, label: r.name })), tableRender: (_v, r) => (r.role === 'SUPER_ADMIN' ? <Tag color="red">Quản trị kỹ thuật</Tag> : r.roleDef?.name ?? '—') },
        { name: 'hamletId', label: 'Tổ dân phố phụ trách', type: 'select', options: (hams.data?.items ?? []).map((h: any) => ({ value: h.id, label: h.name })), inTable: false, help: 'Bắt buộc với vai trò có phạm vi “tổ dân phố”', tableRender: (_v, r) => r.hamlet?.name ?? '—' },
        { name: 'password', label: 'Mật khẩu', inTable: false, help: 'Tối thiểu 10 ký tự, có chữ hoa, chữ thường, chữ số. Khi sửa: để trống nếu không đổi.' },
        { name: 'active', label: 'Đang hoạt động', type: 'switch' },
      ]} defaults={{ active: true }} />
  );
}

// ---------------- Lịch sử hoạt động ----------------
export function Audit() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<string>();
  const [user, setUser] = useState('');
  const [day, setDay] = useState<string>();
  const qs = `page=${page}&pageSize=30${action ? `&action=${action}` : ''}${user ? `&username=${encodeURIComponent(user)}` : ''}${day ? `&from=${day}&to=${day}` : ''}`;
  const list = useQuery({ queryKey: ['audit', qs], queryFn: () => api<any>(`/admin/audit-logs?${qs}`) });
  const lab: Record<string, string> = { EXPORT: 'Xuất dữ liệu', VIEW_PII: 'Xem dữ liệu cá nhân', POST: 'Thêm', PUT: 'Sửa', PATCH: 'Cập nhật', DELETE: 'Xóa', LOGIN: 'Đăng nhập', LOGIN_FAIL: 'Đăng nhập sai', CHANGE_PASSWORD: 'Đổi mật khẩu' };
  return (
    <div>
      <p className="hint">Ghi lại ai đã làm gì và khi nào — gồm cả <b>xem chi tiết có dữ liệu cá nhân</b> và <b>xuất dữ liệu</b> (không lưu nội dung dữ liệu cá nhân).</p>
      <Space wrap style={{ marginBottom: 12 }}>
        <Input type="date" style={{ width: 160 }} onChange={(e) => { setDay(e.target.value || undefined); setPage(1); }} />
        <Input.Search allowClear placeholder="Tài khoản" style={{ width: 180 }} onSearch={(v) => { setUser(v); setPage(1); }} />
        <Select allowClear placeholder="Tất cả hành động" style={{ width: 200 }} value={action} onChange={(v) => { setAction(v); setPage(1); }} options={Object.entries(lab).map(([value, label]) => ({ value, label }))} />
      </Space>
      <Table rowKey="id" size="small" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} pagination={{ current: page, pageSize: 30, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        columns={[{ title: 'Thời gian', dataIndex: 'createdAt', width: 160, render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm:ss') }, { title: 'Tài khoản', dataIndex: 'username', width: 140 },
          { title: 'Hành động', dataIndex: 'action', width: 170, render: (v) => <Pill tone={v === 'EXPORT' || v === 'VIEW_PII' ? 'amber' : v === 'LOGIN_FAIL' ? 'red' : ''}>{lab[v] ?? v}</Pill> },
          { title: 'Đối tượng', dataIndex: 'entity', width: 150 }, { title: 'Chi tiết', dataIndex: 'summary', ellipsis: true }, { title: 'IP', dataIndex: 'ip', width: 130 }]} />
    </div>
  );
}

// ---------------- Quản lý tính năng hệ thống ----------------
export function Features() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['features-admin'], queryFn: () => api<any>('/admin/features') });
  const set = useMutation({
    mutationFn: (p: { key: string; enabled: boolean }) => api(`/admin/features/${p.key}`, { method: 'PUT', body: { enabled: p.enabled } }),
    onSuccess: (_d, p) => { message.success(p.enabled ? 'Đã bật tính năng' : 'Đã tắt tính năng'); qc.invalidateQueries({ queryKey: ['features-admin'] }); qc.invalidateQueries({ queryKey: ['features-enabled'] }); }, onError: showError,
  });
  const items: any[] = q.data?.items ?? [];
  return (
    <div>
      <Alert type="info" showIcon style={{ marginBottom: 14 }} message="Feature Toggle quyết định chức năng có thuộc phạm vi sử dụng hay không; Role/Permission quyết định ai được dùng. Tắt một tính năng sẽ ẩn menu, ô trên Mini App và CHẶN API (403) — nhưng không xóa dữ liệu. Tính năng của bản Công an số cũ được giữ lại, ẩn mặc định và bật lại được." />
      {(q.data?.groups ?? []).map((g: string) => (
        <Box key={g} title={g} className="mt">
          <Table size="small" pagination={false} rowKey="key" dataSource={items.filter((i) => i.group === g)} showHeader={false}
            columns={[{ dataIndex: 'label', render: (v, r: any) => <div style={{ paddingLeft: r.parent ? 22 : 0 }}><b>{r.parent ? '↳ ' : ''}{v}</b>{r.locked ? <> <Tag>Lõi</Tag></> : null}{r.defaultState === 'HIDDEN' ? <> <Tag color="gold">Bản cũ</Tag></> : null}<div className="hint" style={{ margin: 0 }}>{r.description}</div></div> },
              { width: 150, render: (_, r: any) => <span className="hint" style={{ margin: 0 }}>{r.surfaces.map((s: string) => ({ admin: 'Admin', api: 'API', mini: 'Mini App' } as any)[s]).join(' · ')}</span> },
              { width: 170, render: (_, r: any) => (r.enabled && !r.effective ? <Pill tone="amber">Tắt do tính năng cha</Pill> : <Pill tone={r.effective ? 'green' : ''}>{r.effective ? 'Đang bật' : 'Đang ẩn'}</Pill>) },
              { width: 90, render: (_, r: any) => <Switch checked={r.enabled} disabled={r.locked} loading={set.isPending && set.variables?.key === r.key} onChange={(v) => set.mutate({ key: r.key, enabled: v })} /> }]} />
        </Box>))}
      <p className="hint" style={{ marginTop: 12 }}>Foodtour và Điểm bán OCOP đã bị loại khỏi phạm vi sản phẩm nên không có trong danh sách này.</p>
    </div>
  );
}
