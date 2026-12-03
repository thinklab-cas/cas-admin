import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, message } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api, type Session } from '../api';
import { useAuth } from '../auth';

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="login-wrap">
      <Card style={{ width: 400, maxWidth: '92vw' }} variant="borderless">
        <h1 style={{ margin: 0, fontSize: 22 }}>Quản trị Hạc Thành Số</h1>
        <p className="hint">UBND phường Hạc Thành · dành cho cán bộ được cấp tài khoản. Vui lòng đăng nhập để tiếp tục.</p>
        {err ? <Alert type="error" showIcon message={err} style={{ marginBottom: 16 }} /> : null}
        <Form layout="vertical" onFinish={async (v) => {
          setBusy(true); setErr('');
          try { const u = await login(v.username, v.password); nav(u.mustChangePassword ? '/change-password' : '/', { replace: true }); }
          catch (e) { setErr(e instanceof ApiError ? e.message : 'Không đăng nhập được'); } finally { setBusy(false); }
        }}>
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}><Input size="large" prefix={<UserOutlined />} autoFocus autoComplete="username" /></Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}><Input.Password size="large" prefix={<LockOutlined />} autoComplete="current-password" /></Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={busy}>Đăng nhập</Button>
        </Form>
      </Card>
    </div>
  );
}

export function ChangePassword() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <div className="login-wrap">
      <Card style={{ width: 440, maxWidth: '92vw' }} variant="borderless">
        <h1 style={{ margin: 0, fontSize: 22 }}>Đổi mật khẩu</h1>
        {user?.mustChangePassword ? <Alert type="warning" showIcon style={{ margin: '12px 0' }} message="Đây là lần đăng nhập đầu tiên. Vui lòng đặt mật khẩu mới để tiếp tục." /> : null}
        <Form layout="vertical" onFinish={async (v) => {
          if (v.newPassword !== v.confirm) { message.error('Mật khẩu nhập lại chưa khớp'); return; }
          setBusy(true);
          try { const s = await api<Session>('/auth/change-password', { method: 'POST', body: { currentPassword: v.currentPassword, newPassword: v.newPassword } }); setUser(s); message.success('Đã đổi mật khẩu'); nav('/', { replace: true }); }
          catch (e) { message.error(e instanceof ApiError ? (e.fields ? Object.values(e.fields).join('. ') : e.message) : 'Không đổi được mật khẩu'); } finally { setBusy(false); }
        }}>
          <Form.Item name="currentPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}><Input.Password /></Form.Item>
          <Form.Item name="newPassword" label="Mật khẩu mới" extra="Tối thiểu 10 ký tự, gồm chữ hoa, chữ thường và chữ số" rules={[{ required: true, min: 10, message: 'Tối thiểu 10 ký tự' }]}><Input.Password autoComplete="new-password" /></Form.Item>
          <Form.Item name="confirm" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Vui lòng nhập lại mật khẩu mới' }]}><Input.Password autoComplete="new-password" /></Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={busy}>Lưu mật khẩu mới</Button>
        </Form>
      </Card>
    </div>
  );
}
