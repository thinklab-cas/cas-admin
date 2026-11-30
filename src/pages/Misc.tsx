import { DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { ROLE_LABEL, ROLES } from '@cas/shared';
import { Button, Input, Select, Space, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { api, download, showError } from '../api';
import { useAuth } from '../auth';
import { CrudPage } from '../components/CrudPage';

export function Citizens() {
  const [page, setPage] = useState(1); const [q, setQ] = useState(''); const [hamletId, setH] = useState<number>();
  const qs = `page=${page}&pageSize=20${q ? `&q=${encodeURIComponent(q)}` : ''}${hamletId ? `&hamletId=${hamletId}` : ''}`;
  const list = useQuery({ queryKey: ['citizens', qs], queryFn: () => api<any>(`/admin/citizens?${qs}`) });
  const hamlets = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })) });
  return (
    <div>
      <div className="page-head"><h2>Người dân đã đăng ký</h2><Button icon={<DownloadOutlined />} onClick={() => download(`/admin/citizens/export.xlsx?${qs}`, 'nguoi-dan.xlsx').catch(showError)}>Xuất Excel</Button></div>
      <p className="hint">Danh sách che bớt số CCCD để bảo vệ dữ liệu cá nhân. Chỉ dùng thông tin cho mục đích xử lý phản ánh và quản lý địa bàn.</p>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search allowClear placeholder="Tìm theo tên hoặc số điện thoại" style={{ width: 280 }} onSearch={(v) => { setQ(v); setPage(1); }} />
        <Select allowClear showSearch optionFilterProp="label" placeholder="Tổ dân cư" style={{ width: 180 }} options={hamlets.data?.items.map((h: any) => ({ value: h.id, label: h.name }))} onChange={(v) => { setH(v); setPage(1); }} />
      </Space>
      <Table<any> rowKey="id" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Chưa có người dân nào đăng ký.' }}
        pagination={{ current: page, pageSize: 20, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'Họ và tên', render: (_, r) => r.fullName || <span className="hint">{r.zaloName || '(chưa đặt tên)'}</span> },
          { title: 'Điện thoại', dataIndex: 'phone' }, { title: 'CCCD', dataIndex: 'nationalId' }, { title: 'Tổ dân cư', dataIndex: 'hamlet' },
          { title: 'Hồ sơ', dataIndex: 'profileCompleted', render: (v) => (v ? <Tag color="green">Đã hoàn thiện</Tag> : <Tag>Chưa đủ</Tag>) },
          { title: 'Ngày đăng ký', dataIndex: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
        ]} />
    </div>
  );
}

export function Users() {
  const { user } = useAuth();
  const roleOptions = ROLES.filter((r) => user?.role === 'SUPER_ADMIN' || r !== 'SUPER_ADMIN').map((r) => ({ value: r, label: ROLE_LABEL[r] }));
  return (
    <CrudPage resource="users" title="Tài khoản quản trị" searchable={false} canDelete modalWidth={520}
      hint="Tài khoản mới phải đổi mật khẩu ở lần đăng nhập đầu. “Xóa” = vô hiệu hóa tài khoản (vẫn giữ nhật ký thao tác)."
      beforeSubmit={(v) => { const { id, createdAt, lastLoginAt, mustChangePassword, ...rest } = v; if (id) delete (rest as any).username; return { ...rest, password: rest.password || undefined }; }}
      fields={[
        { name: 'username', label: 'Tên đăng nhập', required: true, help: 'Chữ thường, số, dấu . _ -  (không đổi được sau khi tạo)' },
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'role', label: 'Vai trò', type: 'select', required: true, options: roleOptions, tableRender: (v) => ROLE_LABEL[v as keyof typeof ROLE_LABEL] ?? v },
        { name: 'password', label: 'Mật khẩu', inTable: false, help: 'Tối thiểu 10 ký tự, có chữ hoa, chữ thường, chữ số. Khi sửa: để trống nếu không đổi.' },
        { name: 'active', label: 'Đang hoạt động', type: 'switch' },
      ]} defaults={{ active: true }} />
  );
}

export function Audit() {
  const [page, setPage] = useState(1);
  const list = useQuery({ queryKey: ['audit', page], queryFn: () => api<any>(`/admin/audit-logs?page=${page}&pageSize=30`) });
  return (
    <div>
      <div className="page-head"><h2>Nhật ký thao tác</h2></div>
      <p className="hint">Ghi lại ai đã làm gì và khi nào (không lưu nội dung dữ liệu cá nhân).</p>
      <Table rowKey="id" size="small" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }}
        pagination={{ current: page, pageSize: 30, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'Thời gian', dataIndex: 'createdAt', width: 160, render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm:ss') },
          { title: 'Tài khoản', dataIndex: 'username', width: 140 }, { title: 'Hành động', dataIndex: 'action', width: 110 },
          { title: 'Đối tượng', dataIndex: 'entity', width: 160 }, { title: 'Chi tiết', dataIndex: 'summary', ellipsis: true }, { title: 'IP', dataIndex: 'ip', width: 130 },
        ]} />
    </div>
  );
}
