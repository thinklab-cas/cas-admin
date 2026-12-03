import {
  AppstoreOutlined, BankOutlined, BellOutlined, CalendarOutlined, CheckSquareOutlined, ClusterOutlined, DashboardOutlined, EnvironmentOutlined, FileTextOutlined, FolderOpenOutlined, GlobalOutlined,
  HistoryOutlined, KeyOutlined, LockOutlined, LogoutOutlined, MessageOutlined, PhoneOutlined, PlusOutlined, QuestionCircleOutlined, SafetyCertificateOutlined, SettingOutlined, StarOutlined,
  TeamOutlined, ToolOutlined, UnorderedListOutlined, UserOutlined, BarChartOutlined, FileDoneOutlined, PictureOutlined, ReadOutlined, PartitionOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Layout, Menu, Space, Tag } from 'antd';
import { useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './auth';
import { useCan, useFeatures } from './hooks';
import { ChangePassword, Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Settings } from './pages/Settings';
import { Officers } from './pages/Officers';
import { Feedback } from './pages/Feedback';
import { Accounts, Audit, Citizens, Features } from './pages/Misc';
import { About, Banners, Culture, Faq, Hamlets, Hotlines, Legal, News, Timeline, Utilities } from './pages/Content';
import { Broadcast, Pledges, Procedures, Ratings, Reception } from './pages/Engage';
import { ReportArea, ReportHamlet, ReportUsers } from './pages/Reports';
import { Tasks } from './pages/Tasks';
import { MapPage } from './pages/Map';

interface Item { key: string; label: string; title: string; crumb: string; icon: React.ReactNode; module: string; feature: string; el: React.ReactNode; superOnly?: boolean; badge?: 'feedback' | 'procedures' }
/** Menu theo bộ HTML pitching Hạc Thành Số. `feature` = khóa Feature Toggle; `module` = module phân quyền. */
const GROUPS: { group: string; items: Item[] }[] = [
  { group: 'Điều hành', items: [
    { key: '/', label: 'Tổng quan', title: 'Tổng quan', crumb: 'Trung tâm điều hành', icon: <DashboardOutlined />, module: 'dashboard', feature: 'dashboard', el: <Dashboard /> },
    { key: '/report-area', label: 'PA lĩnh vực & địa bàn', title: 'Phản ánh theo lĩnh vực & địa bàn', crumb: 'Thống kê chéo lĩnh vực × tổ dân phố', icon: <BarChartOutlined />, module: 'report_area', feature: 'report_area', el: <ReportArea /> },
    { key: '/report-hamlet', label: 'Báo cáo tổ dân phố', title: 'Báo cáo tổ dân phố', crumb: 'Hiệu quả theo từng tổ: người dùng, phản ánh, xử lý', icon: <FileDoneOutlined />, module: 'report_hamlet', feature: 'report_hamlet', el: <ReportHamlet /> },
    { key: '/report-users', label: 'Người dùng MiniApp', title: 'Người dùng MiniApp', crumb: 'Thống kê tổng hợp – không hiển thị dữ liệu định danh', icon: <TeamOutlined />, module: 'report_users', feature: 'report_users', el: <ReportUsers /> },
  ] },
  { group: 'Tương tác người dân', items: [
    { key: '/news', label: 'Tin tức', title: 'Tin tức', crumb: 'Bài viết hiển thị trên Mini App', icon: <FileTextOutlined />, module: 'news', feature: 'news', el: <News /> },
    { key: '/feedback', label: 'Phản ánh', title: 'Quản lý phản ánh', crumb: 'Tiếp nhận, phân công, xử lý và phản hồi người dân', icon: <MessageOutlined />, module: 'feedback', feature: 'feedback', el: <Feedback />, badge: 'feedback' },
    { key: '/reception', label: 'Lịch tiếp dân', title: 'Lịch tiếp dân', crumb: 'Lịch lãnh đạo tiếp dân và lịch hẹn của người dân', icon: <CalendarOutlined />, module: 'reception', feature: 'reception', el: <Reception /> },
    { key: '/procedures', label: 'Thủ tục hành chính', title: 'Thủ tục hành chính', crumb: 'Danh mục thủ tục hiển thị và hỏi đáp dịch vụ công', icon: <FolderOpenOutlined />, module: 'procedures', feature: 'procedures', el: <Procedures />, badge: 'procedures' },
    { key: '/ratings', label: 'Ý kiến & đánh giá', title: 'Ý kiến & đánh giá', crumb: 'Mức độ hài lòng của người dân', icon: <StarOutlined />, module: 'ratings', feature: 'ratings', el: <Ratings /> },
    { key: '/pledges', label: 'Cam kết', title: 'Cam kết', crumb: 'Mẫu cam kết và bản ký của người dân, hộ kinh doanh', icon: <SafetyCertificateOutlined />, module: 'pledges', feature: 'pledges', el: <Pledges /> },
    { key: '/tasks', label: 'Quản lý nhiệm vụ', title: 'Quản lý nhiệm vụ', crumb: 'Nhiệm vụ giao cho tổ dân phố và cán bộ', icon: <CheckSquareOutlined />, module: 'tasks', feature: 'tasks', el: <Tasks /> },
  ] },
  { group: 'An ninh trật tự & khám phá', items: [
    { key: '/officers', label: 'Cảnh sát khu vực', title: 'Cảnh sát khu vực', crumb: 'Cán bộ phụ trách địa bàn, bản đồ, liên hệ', icon: <EnvironmentOutlined />, module: 'officers', feature: 'officers', el: <Officers /> },
    { key: '/hotlines', label: 'Đường dây nóng', title: 'Đường dây nóng', crumb: 'Số trực ban và khẩn cấp', icon: <PhoneOutlined />, module: 'hotlines', feature: 'hotlines', el: <Hotlines /> },
    { key: '/legal', label: 'Phổ biến pháp luật', title: 'Phổ biến pháp luật', crumb: 'Văn bản, cảnh báo, hướng dẫn', icon: <ReadOutlined />, module: 'legal', feature: 'legal', el: <Legal /> },
    { key: '/culture', label: 'Văn hóa – Du lịch', title: 'Văn hóa – Du lịch', crumb: 'Di tích, công viên, lễ hội, sự kiện', icon: <BankOutlined />, module: 'culture', feature: 'culture', el: <Culture /> },
  ] },
  { group: 'Địa bàn & tổ chức', items: [
    { key: '/hamlets', label: 'Tổ dân phố', title: 'Tổ dân phố', crumb: 'Tổ trưởng và CSKV phụ trách', icon: <UnorderedListOutlined />, module: 'hamlets', feature: 'hamlets', el: <Hamlets /> },
    { key: '/map', label: 'Bản đồ khu vực', title: 'Bản đồ khu vực', crumb: 'Điểm phản ánh theo lĩnh vực', icon: <GlobalOutlined />, module: 'map', feature: 'map', el: <MapPage /> },
    { key: '/about', label: 'Giới thiệu phường', title: 'Giới thiệu phường', crumb: 'Bộ máy, liên hệ (số liệu ở Cài đặt)', icon: <PartitionOutlined />, module: 'about', feature: 'about', el: <About /> },
  ] },
  { group: 'Hệ thống', items: [
    { key: '/broadcast', label: 'Thông báo Broadcast', title: 'Thông báo Broadcast', crumb: 'Gửi thông báo toàn phường hoặc theo tổ dân phố', icon: <BellOutlined />, module: 'broadcast', feature: 'broadcast', el: <Broadcast /> },
    { key: '/accounts', label: 'Tài khoản & phân quyền', title: 'Tài khoản & phân quyền', crumb: 'Phân quyền theo vai trò · mỗi cán bộ một tài khoản', icon: <LockOutlined />, module: 'accounts', feature: 'accounts', el: <Accounts /> },
    { key: '/audit', label: 'Lịch sử hoạt động', title: 'Lịch sử hoạt động', crumb: 'Ghi lại thao tác theo từng tài khoản', icon: <HistoryOutlined />, module: 'audit', feature: 'audit', el: <Audit /> },
    { key: '/settings', label: 'Cài đặt', title: 'Cài đặt', crumb: 'Cấu hình đơn vị, thời hạn xử lý, bảo vệ dữ liệu', icon: <SettingOutlined />, module: 'settings', feature: 'settings', el: <Settings /> },
    { key: '/features', label: 'Quản lý tính năng', title: 'Quản lý tính năng hệ thống', crumb: 'Bật/tắt module — chỉ Quản trị kỹ thuật', icon: <ToolOutlined />, module: 'features', feature: 'features', el: <Features />, superOnly: true },
  ] },
  { group: 'Tính năng cũ (đang bật lại)', items: [
    { key: '/faq', label: 'Trợ lý ảo', title: 'Trợ lý ảo (bản cũ)', crumb: 'Hỏi đáp theo lĩnh vực', icon: <QuestionCircleOutlined />, module: 'faq', feature: 'faq', el: <Faq /> },
    { key: '/timeline', label: 'Lịch sử hình thành', title: 'Lịch sử hình thành (bản cũ)', crumb: 'Mốc lịch sử đơn vị', icon: <ClusterOutlined />, module: 'timeline', feature: 'timeline', el: <Timeline /> },
    { key: '/banners', label: 'Banner trang chủ', title: 'Banner trang chủ (bản cũ)', crumb: 'Slider giao diện cũ', icon: <PictureOutlined />, module: 'banners', feature: 'banners', el: <Banners /> },
    { key: '/utilities', label: 'Tiện ích', title: 'Tiện ích (bản cũ)', crumb: 'Khối tiện ích giao diện cũ', icon: <AppstoreOutlined />, module: 'utilities', feature: 'utilities', el: <Utilities /> },
    { key: '/citizens', label: 'Người dân', title: 'Người dân (bản cũ)', crumb: 'Danh sách có thông tin cá nhân (đã che)', icon: <UserOutlined />, module: 'citizens', feature: 'citizens', el: <Citizens /> },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);

function Shell() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const can = useCan();
  const { on, ready } = useFeatures();
  const [collapsed, setCollapsed] = useState(false);
  const counts = useQuery({ queryKey: ['feedback-counts'], enabled: !!user && !user?.mustChangePassword && can('feedback'), queryFn: () => api<any>('/admin/feedbacks/counts'), refetchInterval: 60_000 });
  const qa = useQuery({ queryKey: ['questions', 'PENDING'], enabled: !!user && !user?.mustChangePassword && can('procedures'), queryFn: () => api<any>('/admin/questions?status=PENDING'), refetchInterval: 60_000 });
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  const visible = (i: Item) => (!i.superOnly || user.role === 'SUPER_ADMIN') && on(i.feature) && can(i.module, 'view') && (ready || i.feature === 'dashboard');
  const allowed = ALL.filter(visible);
  const badge = (b?: string) => { const n = b === 'feedback' ? counts.data?.NEW : b === 'procedures' ? qa.data?.items?.length : 0; return n ? <span className="cnt">{n}</span> : null; };
  const menu = GROUPS.map((g) => ({ type: 'group' as const, label: g.group, children: g.items.filter(visible).map((i) => ({ key: i.key, icon: i.icon, label: <Link to={i.key}>{i.label}{badge(i.badge)}</Link> })) })).filter((g) => g.children.length);
  const sel = allowed.filter((i) => i.key !== '/' && loc.pathname.startsWith(i.key)).sort((a, b) => b.key.length - a.key.length)[0] ?? allowed.find((i) => i.key === '/');
  const quick = [
    { label: 'Thêm tin tức', to: '/news?new=1', ok: on('news') && can('news', 'create') },
    { label: 'Thêm nhiệm vụ', to: '/tasks?new=1', ok: on('tasks') && can('tasks', 'create') },
    { label: 'Tạo thông báo', to: '/broadcast?new=1', ok: on('broadcast') && can('broadcast', 'create') },
  ].filter((x) => x.ok);
  const initials = user.fullName.split(' ').slice(-2).map((w) => w[0]).join('').toUpperCase();
  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Layout.Sider width={252} collapsible collapsed={collapsed} onCollapse={setCollapsed} theme="light" style={{ borderRight: '1px solid var(--line)', position: 'sticky', top: 0, height: '100vh', overflow: 'auto' }}>
        <div className="side-brand"><div className="logo"><svg viewBox="0 0 24 24" width="22" height="22"><polygon points="12,2 14.6,9 22,9 16,13.6 18.3,21 12,16.5 5.7,21 8,13.6 2,9 9.4,9" fill="#B3121B" /></svg></div>{!collapsed ? <div><b>UBND phường Hạc Thành</b><small>Hệ thống quản trị Hạc Thành Số</small></div> : null}</div>
        {!collapsed && quick.length ? <div className="quick">{quick.map((q) => <button key={q.to} onClick={() => nav(q.to)}><PlusOutlined />{q.label}</button>)}</div> : null}
        <Menu mode="inline" selectedKeys={[sel?.key ?? '/']} items={menu} style={{ borderInlineEnd: 0, padding: '6px 6px 20px' }} />
        {!collapsed ? <div className="side-me"><div className="av">{initials}</div><div><b>{user.fullName}</b><small>{user.role === 'SUPER_ADMIN' ? 'Quản trị kỹ thuật' : user.roleName}</small></div></div> : null}
      </Layout.Sider>
      <Layout style={{ background: 'transparent' }}>
        <Layout.Header className="topbar">
          <div><h1>{sel?.title ?? 'Quản trị'}</h1><div className="crumb">{sel?.crumb}</div></div>
          <Space>
            <Tag color={user.scope === 'HAMLET' ? 'gold' : 'default'}>{user.scope === 'HAMLET' ? 'Phạm vi: tổ dân phố của bạn' : 'Toàn phường'}</Tag>
            <Button icon={<KeyOutlined />} onClick={() => nav('/change-password')}>Đổi mật khẩu</Button>
            <Button icon={<LogoutOutlined />} onClick={async () => { await logout(); nav('/login'); }}>Đăng xuất</Button>
          </Space>
        </Layout.Header>
        <Layout.Content style={{ padding: '22px 24px 60px', maxWidth: 1400, width: '100%' }}>
          <Routes>
            {allowed.map((i) => <Route key={i.key} path={i.key === '/' ? '/' : `${i.key}/*`} element={i.el} />)}
            <Route path="*" element={<div className="empty"><h3>Không tìm thấy trang, tính năng đang tắt hoặc bạn chưa có quyền</h3><Link to="/">Về trang tổng quan</Link></div>} />
          </Routes>
        </Layout.Content>
      </Layout>
    </Layout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<ChangeGate />} />
      <Route path="/*" element={<Shell />} />
    </Routes>
  );
}
function ChangeGate() { const { user } = useAuth(); return user ? <ChangePassword /> : <Navigate to="/login" replace />; }
