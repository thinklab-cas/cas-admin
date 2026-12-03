import { DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Select, Skeleton, Space, Table } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, download, showError } from '../api';
import { Box, HBars, Kpi, LineChart } from '../components/charts';
import { useCan } from '../hooks';

export function ReportArea() {
  const can = useCan();
  const q = useQuery({ queryKey: ['report-matrix'], queryFn: () => api<any>('/admin/reports/matrix') });
  if (q.isLoading || !q.data) return <Skeleton active />;
  const { fields, rows } = q.data;
  const mx = Math.max(1, ...rows.flatMap((r: any) => r.counts));
  return (
    <Box title="Ma trận phản ánh theo lĩnh vực × tổ dân phố" sub="Ô càng đậm càng nhiều phản ánh" action={can('report_area', 'export') ? <Button size="small" icon={<DownloadOutlined />} onClick={() => download('/admin/reports/matrix.xlsx', 'phan-anh-linh-vuc-dia-ban.xlsx').catch(showError)}>Xuất Excel</Button> : null}>
      <Table<any> size="small" pagination={false} rowKey="hamletId" dataSource={rows} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Chưa có tổ dân phố' }}
        columns={[{ title: 'Tổ dân phố', dataIndex: 'hamlet', render: (v) => <b>{v}</b> },
          ...fields.map((f: any, i: number) => ({ title: f.name, align: 'center' as const, render: (_: any, r: any) => { const v = r.counts[i]; return <span className="heat" style={{ background: v ? f.color : 'transparent', opacity: v ? 0.25 + (0.75 * v) / mx : 1, color: v ? '#fff' : '#bbb' }}>{v || '·'}</span>; } })),
          { title: 'Tổng', align: 'center' as const, dataIndex: 'total', render: (v: number) => <b>{v}</b> }]} />
    </Box>
  );
}

export function ReportHamlet() {
  const can = useCan();
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [area, setArea] = useState<string>();
  const qs = `month=${month}${area ? `&area=${encodeURIComponent(area)}` : ''}`;
  const q = useQuery({ queryKey: ['report-hamlets', qs], queryFn: () => api<any>(`/admin/reports/hamlets?${qs}`) });
  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker picker="month" allowClear={false} value={dayjs(month + '-01')} onChange={(v) => v && setMonth(v.format('YYYY-MM'))} format="[Tháng] MM/YYYY" />
        <Select allowClear placeholder="Tất cả khu vực" style={{ width: 200 }} value={area} onChange={setArea} options={(q.data?.areas ?? []).map((a: string) => ({ value: a, label: a }))} />
        {can('report_hamlet', 'export') ? <Button icon={<DownloadOutlined />} onClick={() => download(`/admin/reports/hamlets.xlsx?${qs}`, `bao-cao-to-dan-pho-${month}.xlsx`).catch(showError)}>Xuất báo cáo Excel</Button> : null}
      </Space>
      <Table<any> size="middle" loading={q.isLoading} rowKey="hamletId" dataSource={q.data?.rows} pagination={false} scroll={{ x: 'max-content' }}
        columns={[{ title: 'Tổ dân phố', dataIndex: 'hamlet', render: (v) => <b>{v}</b> }, { title: 'Khu vực', dataIndex: 'area', render: (v) => v || '—' },
          { title: 'Tổ trưởng', dataIndex: 'leaderName', render: (v) => v || <span className="hint">[Chưa cập nhật]</span> },
          { title: 'Người dùng MiniApp', dataIndex: 'users' }, { title: 'Phản ánh', dataIndex: 'feedbacks' }, { title: 'Hoàn thành', dataIndex: 'done' },
          { title: 'Quá hạn', dataIndex: 'late', render: (v) => (v ? <span className="pill p-red">{v}</span> : 0) },
          { title: 'Tỷ lệ xử lý', dataIndex: 'rate', render: (v, r) => <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="progress" style={{ width: 90 }}><i style={{ width: `${v}%` }} /></div><span className="hint" style={{ margin: 0 }}>{r.feedbacks ? `${v}%` : '—'}</span></div> }]} />
    </div>
  );
}

export function ReportUsers() {
  const q = useQuery({ queryKey: ['report-users'], queryFn: () => api<any>('/admin/reports/miniapp-users') });
  if (q.isLoading || !q.data) return <Skeleton active />;
  const u = q.data;
  return (
    <div>
      <div className="g4">
        <Kpi label="Tổng tài khoản" value={u.total.toLocaleString('vi')} sub="Đã mở Mini App" />
        <Kpi tone="g" label="Đã chọn tổ dân phố" value={u.withHamlet.toLocaleString('vi')} sub={`${u.withHamletRate}% tài khoản`} />
        <Kpi tone="a" label="Chưa chọn tổ dân phố" value={u.noHamlet.toLocaleString('vi')} sub={`${100 - u.withHamletRate}% tài khoản`} />
        <Kpi tone="b" label="Theo dõi OA / lượt truy cập" value="Chưa kết nối" sub="Cần tích hợp Zalo OA / analytics" />
      </div>
      <div className="g2 mt">
        <Box title="Tăng trưởng tài khoản" sub="30 ngày gần nhất"><LineChart series={[u.growth.map((g: any) => g.accounts)]} labels={u.growth.map((g: any) => g.date.slice(8) + '/' + g.date.slice(5, 7))} colors={['#B3121B']} every={5} /></Box>
        <Box title="Tài khoản theo tổ dân phố" sub="Top 8, không tính “chưa xác định”">{u.byHamlet.length ? <HBars items={u.byHamlet.map((h: any) => ({ n: h.name, v: h.count, c: 'var(--blue)' }))} /> : <p className="hint">Chưa có người dân chọn tổ dân phố.</p>}</Box>
      </div>
      <Alert className="mt" type="success" showIcon style={{ marginTop: 14 }} message="Theo thiết kế bảo vệ dữ liệu: Mini App không thu số CCCD, không thu ảnh khuôn mặt. Trang này chỉ hiển thị số liệu tổng hợp; danh sách chi tiết chỉ dành cho vai trò được cấp quyền và mọi lần xem/xuất đều ghi nhật ký." />
      <p className="hint">Số “theo dõi OA”, “lượt truy cập”, “giờ sử dụng” trong bản demo cần nguồn dữ liệu từ Zalo OA/analytics — hệ thống chưa tích hợp nên không hiển thị số giả. Xem <Link to="/features">Quản lý tính năng</Link> / tài liệu để biết hướng tích hợp.</p>
    </div>
  );
}
