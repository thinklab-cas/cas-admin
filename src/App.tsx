import { BellOutlined, CalendarOutlined, ClusterOutlined, DashboardOutlined, FileTextOutlined, FolderOpenOutlined, HistoryOutlined, HomeOutlined, KeyOutlined, LogoutOutlined, MessageOutlined, PictureOutlined, QuestionCircleOutlined, SafetyCertificateOutlined, SettingOutlined, TeamOutlined, ToolOutlined, UnorderedListOutlined, UserOutlined, AppstoreOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { ADMIN_PERMISSIONS, ROLE_LABEL, type Role } from '@cas/shared';
import { Button, Layout, Menu, Space, Tag } from 'antd';
import { useState } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth';
import { ChangePassword, Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Settings } from './pages/Settings';
import { Officers } from './pages/Officers';
import { Feedback } from './pages/Feedback';
import { Audit, Citizens, Users } from './pages/Misc';
import { Assistant, Banners, FeedbackCategories, Hamlets, MenuItems, News, Portal, Reception, Services, Utilities } from './pages/Content';

interface Item { key: string; label: string; icon: React.ReactNode; roles: Role[]; el: React.ReactNode }
const S = ADMIN_PERMISSIONS;
const items: (Item | { group: string })[] = [
  { key: '/', label: 'Tổng quan', icon: <DashboardOutlined />, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'HANDLER'], el: <Dashboard /> },
  { group: 'Tiếp nhận' },
  { key: '/feedback', label: 'Phản ánh góp ý', icon: <MessageOutlined />, roles: S.feedback, el: <Feedback /> },
  { key: '/citizens', label: 'Người dân', icon: <TeamOutlined />, roles: S.citizens, el: <Citizens /> },
  { group: 'Nội dung' },
  { key: '/news', label: 'Tin tức ANTT', icon: <FileTextOutlined />, roles: S.content, el: <News /> },
  { key: '/services', label: 'Dịch vụ hành chính', icon: <FolderOpenOutlined />, roles: S.content, el: <Services /> },
  { key: '/assistant', label: 'Trợ lý ảo CAND', icon: <QuestionCircleOutlined />, roles: S.content, el: <Assistant /> },
  { key: '/portal', label: 'Cổng thông tin số', icon: <ClusterOutlined />, roles: S.content, el: <Portal /> },
  { key: '/reception', label: 'Lịch tiếp dân', icon: <CalendarOutlined />, roles: S.content, el: <Reception /> },
  { key: '/banners', label: 'Banner trang chủ', icon: <PictureOutlined />, roles: S.content, el: <Banners /> },
  { group: 'Cấu hình' },
  { key: '/officers', label: 'Cảnh sát khu vực', icon: <EnvironmentOutlined />, roles: S.settings, el: <Officers /> },
  { key: '/hamlets', label: 'Tổ dân cư', icon: <UnorderedListOutlined />, roles: S.settings, el: <Hamlets /> },
  { key: '/feedback-categories', label: 'Loại phản ánh', icon: <BellOutlined />, roles: S.settings, el: <FeedbackCategories /> },
  { key: '/menu-items', label: 'Ô chức năng trang chủ', icon: <AppstoreOutlined />, roles: S.settings, el: <MenuItems /> },
  { key: '/utilities', label: 'Tiện ích', icon: <ToolOutlined />, roles: S.settings, el: <Utilities /> },
  { key: '/settings', label: 'Cấu hình đơn vị', icon: <SettingOutlined />, roles: S.settings, el: <Settings /> },
  { group: 'Hệ thống' },
  { key: '/users', label: 'Tài khoản quản trị', icon: <UserOutlined />, roles: S.users, el: <Users /> },
  { key: '/audit', label: 'Nhật ký thao tác', icon: <HistoryOutlined />, roles: S.audit, el: <Audit /> },
];

function Shell() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  const allowed = items.filter((i): i is Item => 'key' in i && i.roles.includes(user.role));
  const menu: any[] = [{ type: 'group', label: 'Chung', children: [] }];
  for (const i of items) {
    if ('group' in i) menu.push({ type: 'group', label: i.group, children: [] });
    else if (i.roles.includes(user.role)) menu[menu.length - 1].children.push({ key: i.key, icon: i.icon, label: <Link to={i.key}>{i.label}</Link> });
  }
  const visible = menu.filter((g) => g.children.length);
  const sel = allowed.filter((i) => i.key !== '/' && loc.pathname.startsWith(i.key)).sort((a, b) => b.key.length - a.key.length)[0]?.key ?? '/';
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider width={248} collapsible collapsed={collapsed} onCollapse={setCollapsed} theme="light" style={{ borderRight: '1px solid #e6ebf2', position: 'sticky', top: 0, height: '100vh', overflow: 'auto' }}>
        <div className="brand"><HomeOutlined /> {!collapsed && <span>Công an số</span>}</div>
        <Menu mode="inline" selectedKeys={[sel]} items={visible} style={{ borderInlineEnd: 0 }} />
      </Layout.Sider>
      <Layout>
        <Layout.Header className="topbar">
          <span className="hint" style={{ margin: 0 }}>Hệ thống quản trị nội dung</span>
          <Space>
            <SafetyCertificateOutlined /> <b>{user.fullName}</b> <Tag color="blue">{ROLE_LABEL[user.role]}</Tag>
            <Button icon={<KeyOutlined />} onClick={() => nav('/change-password')}>Đổi mật khẩu</Button>
            <Button icon={<LogoutOutlined />} onClick={async () => { await logout(); nav('/login'); }}>Đăng xuất</Button>
          </Space>
        </Layout.Header>
        <Layout.Content style={{ padding: 24, maxWidth: 1400, width: '100%' }}>
          <Routes>
            {allowed.map((i) => <Route key={i.key} path={i.key === '/' ? '/' : `${i.key}/*`} element={i.el} />)}
            <Route path="*" element={<div className="empty"><h3>Không tìm thấy trang hoặc bạn chưa có quyền</h3><Link to="/">Về trang tổng quan</Link></div>} />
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
export { Outlet };
