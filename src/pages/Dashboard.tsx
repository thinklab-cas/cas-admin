import { AlertOutlined, CheckCircleOutlined, ClockCircleOutlined, FolderOutlined, MessageOutlined, ShoppingOutlined, StarOutlined, TeamOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Skeleton } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useFeatures } from '../hooks';
import { Box, Donut, HBars, Kpi, LineChart } from '../components/charts';

export function Dashboard() {
  const nav = useNavigate();
  const { on } = useFeatures();
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<any>('/admin/dashboard?days=30') });
  if (q.isLoading || !q.data) return <Skeleton active />;
  const d = q.data, k = d.kpis;
  const go = (path: string) => () => nav(path);
  return (
    <div>
      {d.todo?.length ? (
        <Alert type="warning" showIcon style={{ marginBottom: 14 }} message="Việc cần hoàn thiện trước khi chạy thật"
          description={<div className="todo-chips">{d.todo.map((t: any) => <Link key={t.key} to={t.path}>{t.label.replace(/ \(.*\)$/, '').replace(/ — .*/, '')}{t.count > 1 ? ` (${t.count})` : ''}</Link>)}</div>} />
      ) : null}
      <div className="kpi-grid">
        <Kpi label="Tổng phản ánh" value={k.total} sub={k.monthDelta == null ? `${k.monthCount} trong tháng này` : `${k.monthDelta >= 0 ? '+' : ''}${k.monthDelta}% so với tháng trước`} icon={<MessageOutlined />} />
        <Kpi tone="g" label="Đã hoàn thành" value={k.done} sub={`${k.doneRate}%${k.onTimeRate != null ? ` · đúng hạn ${k.onTimeRate}%` : ''}`} icon={<CheckCircleOutlined />} />
        <Kpi tone="a" label="Chờ tiếp nhận" value={k.waiting} sub="Cần phân công" icon={<ClockCircleOutlined />} />
        <Kpi tone="b" label="Đang xử lý" value={k.doing} sub="Đã giao cán bộ" icon={<TeamOutlined />} />
        <Kpi tone="r" label="Quá hạn" value={k.late} sub="Cần đôn đốc" icon={<AlertOutlined />} />
        <Kpi label="Hài lòng" value={k.ratingAvg != null ? `${String(k.ratingAvg).replace('.', ',')}★` : '—'} sub={k.ratingCount ? `Từ ${k.ratingCount} đánh giá` : 'Chưa có đánh giá'} icon={<StarOutlined />} />
      </div>
      <div className="g21 mt">
        <Box title="Diễn biến phản ánh theo ngày" sub="Tiếp nhận và hoàn thành · 30 ngày gần nhất" action={<div className="legend"><span><i style={{ background: '#B3121B' }} />Tiếp nhận</span><span><i style={{ background: '#1F8A4C' }} />Hoàn thành</span></div>}>
          <LineChart series={[d.series.map((s: any) => s.received), d.series.map((s: any) => s.done)]} labels={d.series.map((s: any) => s.date.slice(8) + '/' + s.date.slice(5, 7))} colors={['#B3121B', '#1F8A4C']} />
        </Box>
        <Box title="Cảnh báo & nhắc việc" sub="Bấm để mở danh sách">
          <div className="alert-card" style={{ background: '#FFF9EC' }} onClick={go('/feedback?status=NEW')}><ClockCircleOutlined /><div><b>{d.alerts.waiting} phản ánh chờ tiếp nhận</b><small>Quá thời hạn tiếp nhận sẽ chuyển quá hạn</small></div></div>
          <div className="alert-card" style={{ background: '#FFF4F3', color: 'var(--red)' }} onClick={go('/feedback?late=1')}><AlertOutlined /><div><b>{d.alerts.late} phản ánh quá hạn xử lý</b><small style={{ color: 'var(--mute)' }}>Tự động ghi nhận leo thang</small></div></div>
          {on('procedures.qa') ? <div className="alert-card" style={{ background: '#EEF3FE', color: 'var(--blue)' }} onClick={go('/procedures')}><FolderOutlined /><div><b>{d.alerts.questionsPending} câu hỏi dịch vụ công chưa trả lời</b><small style={{ color: 'var(--mute)' }}>{on('reception.appointments') ? `${d.alerts.appointmentsPending} lịch hẹn chờ xác nhận` : ''}</small></div></div> : null}
          {on('tasks') ? <div className="alert-card" style={{ background: '#EEF8F2', color: 'var(--green)' }} onClick={go('/tasks')}><ShoppingOutlined /><div><b>{d.alerts.tasksLate} nhiệm vụ quá hạn</b><small style={{ color: 'var(--mute)' }}>Xem tiến độ theo tổ dân phố</small></div></div> : null}
        </Box>
      </div>
      <div className="g3 mt">
        <Box title="Phân loại theo lĩnh vực"><Donut items={d.byField.map((f: any) => ({ n: f.name, v: f.count, c: f.color }))} /></Box>
        <Box title="Tổ dân phố có nhiều phản ánh" action={on('report_area') ? <Link to="/report-area">Xem tất cả</Link> : null}>
          {d.topHamlets.length ? <HBars items={d.topHamlets.map((h: any) => ({ n: h.name, v: h.count }))} /> : <p className="hint">Chưa có phản ánh gắn tổ dân phố.</p>}
        </Box>
        <Box title="Người dùng MiniApp" sub="Số liệu tổng hợp">
          <div className="g2"><Kpi label="Tài khoản" value={d.miniapp.accounts.toLocaleString('vi')} sub="Đã mở Mini App" /><Kpi tone="a" label="Chưa chọn TDP" value={`${d.miniapp.noHamletRate}%`} sub={`${d.miniapp.noHamlet.toLocaleString('vi')} tài khoản`} /></div>
          <div className="note" style={{ marginTop: 10 }}>Tỷ lệ chưa chọn tổ dân phố cao làm thông báo theo khu dân cư không đến đúng người. Giao nhiệm vụ vận động theo tổ.</div>
        </Box>
      </div>
    </div>
  );
}
