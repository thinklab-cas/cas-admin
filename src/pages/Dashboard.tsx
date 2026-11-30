import { WarningOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { FEEDBACK_STATUS_LABEL, type FeedbackStatus } from '@cas/shared';
import { Alert, Card, Col, List, Row, Skeleton, Statistic, Tag } from 'antd';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { api } from '../api';

export function Dashboard() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<any>('/admin/dashboard') });
  if (q.isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (q.isError || !q.data) return <Alert type="error" showIcon message="Không tải được dữ liệu tổng quan" description="Vui lòng tải lại trang. Nếu vẫn lỗi, liên hệ bộ phận kỹ thuật." />;
  const d = q.data;
  const max = Math.max(1, ...d.feedbackPerDay.map((x: any) => x.count));
  const color: Record<string, string> = { NEW: 'red', PROCESSING: 'orange', REPLIED: 'green', CLOSED: 'default' };
  return (
    <div>
      <div className="page-head"><h2>Tổng quan</h2></div>
      {d.todo.length ? (
        <Card style={{ marginBottom: 16, borderColor: '#F2A900' }} title={<span><WarningOutlined style={{ color: '#B26A00' }} /> Việc cần hoàn thiện trước khi chạy thật</span>}>
          <p className="hint" style={{ marginTop: 0 }}>Các mục dưới đây còn là nội dung mẫu/giữ chỗ. Sau khi bạn sửa và lưu, mục sẽ tự biến mất khỏi danh sách.</p>
          <List size="small" dataSource={d.todo} renderItem={(t: any) => <List.Item actions={[<Link to={t.path} key="go">Đi tới sửa</Link>]}>{t.label} <Tag color="gold">{t.count}</Tag></List.Item>} />
        </Card>
      ) : <Alert type="success" showIcon message="Tất cả nội dung giữ chỗ đã được thay bằng thông tin thật." style={{ marginBottom: 16 }} />}
      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}><Card><Statistic title="Người dân đã đăng ký" value={d.citizens} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Đã hoàn thiện hồ sơ" value={d.citizensCompleted} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Tin đã xuất bản" value={d.news.published} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Tin nháp" value={d.news.draft} /></Card></Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} md={12}>
          <Card title="Phản ánh theo trạng thái">
            <Row gutter={8}>{(Object.keys(FEEDBACK_STATUS_LABEL) as FeedbackStatus[]).map((s) => (
              <Col span={6} key={s}><Statistic title={FEEDBACK_STATUS_LABEL[s]} value={d.feedbackByStatus[s] ?? 0} valueStyle={{ color: s === 'NEW' ? '#B3261E' : undefined }} /></Col>))}</Row>
            <h4 style={{ marginTop: 20 }}>14 ngày gần đây</h4>
            <div className="bars" role="img" aria-label="Biểu đồ số phản ánh theo ngày">
              {d.feedbackPerDay.length === 0 ? <span className="hint">Chưa có phản ánh trong 14 ngày qua.</span> : d.feedbackPerDay.map((x: any) => (
                <div key={x.date} className="bar" title={`${dayjs(x.date).format('DD/MM')}: ${x.count}`}><span style={{ height: `${(x.count / max) * 100}%` }} /><em>{dayjs(x.date).format('DD/MM')}</em></div>))}
            </div>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Phản ánh mới nhất" extra={<Link to="/feedback">Xem tất cả</Link>}>
            <List dataSource={d.recentFeedbacks} locale={{ emptyText: 'Chưa có phản ánh nào.' }} renderItem={(f: any) => (
              <List.Item><List.Item.Meta title={<Link to={`/feedback?open=${f.id}`}>{f.title}</Link>} description={`${f.code} · ${dayjs(f.createdAt).format('DD/MM/YYYY HH:mm')}`} /><Tag color={color[f.status]}>{FEEDBACK_STATUS_LABEL[f.status as FeedbackStatus]}</Tag></List.Item>)} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
