import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Form, Input, InputNumber, Row, Select, Skeleton, Switch, Tabs, Tag, message } from 'antd';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, showError } from '../api';
import { ImageUpload } from '../components/ImageUpload';
import { MapPicker } from '../components/MapPicker';
import { useCan, useFeatures } from '../hooks';
import { Departments, FeedbackCategories, MenuItems } from './Content';

export function Settings() {
  const [sp, setSp] = useSearchParams();
  const { on } = useFeatures();
  const can = useCan();
  return (
    <Tabs activeKey={sp.get('tab') ?? 'unit'} onChange={(k) => setSp({ tab: k }, { replace: true })} items={[
      { key: 'unit', label: 'Cấu hình đơn vị', children: <UnitForm /> },
      ...(on('feedback.sla') ? [{ key: 'sla', label: 'Thời hạn xử lý & leo thang', children: <SlaTab /> }] : []),
      { key: 'privacy', label: 'Bảo vệ dữ liệu cá nhân', children: <PrivacyTab /> },
      { key: 'fields', label: 'Lĩnh vực phản ánh', children: <FeedbackCategories /> },
      { key: 'depts', label: 'Đơn vị chủ trì', children: <Departments /> },
      ...(can('settings', 'edit') ? [{ key: 'home', label: 'Ô trang chủ Mini App', children: <MenuItems /> }] : []),
    ]} />
  );
}

function useSettings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['settings'], queryFn: () => api<any>('/admin/settings') });
  const save = useMutation({ mutationFn: (v: any) => { const { unitTypeLabel: _u, id: _i, updatedAt: _t, confirmedAt: _c, ...body } = { ...q.data, ...v }; return api('/admin/settings', { method: 'PUT', body }); }, onSuccess: () => { message.success('Đã lưu cấu hình'); qc.invalidateQueries(); }, onError: showError });
  return { q, save };
}

function UnitForm() {
  const [form] = Form.useForm();
  const can = useCan();
  const { q, save } = useSettings();
  useEffect(() => { if (q.data) form.setFieldsValue(q.data); }, [q.data]);
  if (q.isLoading) return <Skeleton active />;
  const placeholder = !q.data?.confirmedAt;
  const ro = !can('settings', 'edit');
  return (
    <div>
      <div className="page-head"><span /><Button type="primary" size="large" disabled={ro} loading={save.isPending} onClick={() => form.validateFields().then((v) => save.mutate(v)).catch(() => message.warning('Vui lòng kiểm tra các ô báo lỗi'))}>Lưu cấu hình</Button></div>
      {placeholder ? <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="Thông tin đơn vị vẫn là giữ chỗ" description="Rà soát tên phường, địa chỉ, số điện thoại thật rồi bấm “Lưu cấu hình”. Tên đơn vị sẽ tự đổi trên toàn bộ ứng dụng." /> : null}
      <Form form={form} layout="vertical" requiredMark="optional" disabled={ro}>
        <Row gutter={16}>
          <Col xs={24} lg={14}>
            <Card title="Thông tin đơn vị" style={{ marginBottom: 16 }}>
              <Row gutter={12}>
                <Col span={8}><Form.Item name="unitType" label="Loại đơn vị" rules={[{ required: true }]}><Select options={[{ value: 'XA', label: 'Xã' }, { value: 'PHUONG', label: 'Phường' }, { value: 'THI_TRAN', label: 'Thị trấn' }]} /></Form.Item></Col>
                <Col span={16}><Form.Item name="placeName" label="Tên phường/xã" extra="Chỉ nhập tên địa danh. Tên đầy đủ sẽ là “UBND phường …”." rules={[{ required: true, message: 'Vui lòng nhập tên' }]}><Input /></Form.Item></Col>
              </Row>
              <Form.Item name="address" label="Địa chỉ trụ sở" rules={[{ required: true, message: 'Vui lòng nhập địa chỉ' }]}><Input /></Form.Item>
              <Row gutter={12}>
                <Col span={12}><Form.Item name="hotline" label="Số điện thoại trực ban (hotline)" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}><Input /></Form.Item></Col>
                <Col span={12}><Form.Item name="primaryColor" label="Màu chủ đạo" rules={[{ required: true, pattern: /^#[0-9a-fA-F]{6}$/, message: 'Màu dạng #RRGGBB' }]}><Input /></Form.Item></Col>
              </Row>
              <Form.Item name="slogan" label="Khẩu hiệu"><Input /></Form.Item>
              <Form.Item name="workingHours" label="Giờ làm việc"><Input /></Form.Item>
              <Form.Item name="logoUrl" label="Logo / huy hiệu"><ImageUpload /></Form.Item>
            </Card>
            <Card title="Giới thiệu phường (hiển thị ở Mini App)">
              <Form.Item name="addressIntro" label="Giới thiệu ngắn"><Input.TextArea rows={4} maxLength={4000} showCount /></Form.Item>
              <Row gutter={12}>
                <Col span={6}><Form.Item name={['facts', 'population']} label="Dân số"><Input placeholder="197.142" /></Form.Item></Col>
                <Col span={6}><Form.Item name={['facts', 'area']} label="Diện tích"><Input placeholder="24,63 km²" /></Form.Item></Col>
                <Col span={6}><Form.Item name={['facts', 'areaCount']} label="Số khu vực"><Input placeholder="12" /></Form.Item></Col>
                <Col span={6}><Form.Item name={['facts', 'policePoints']} label="Điểm tiếp dân CA"><Input placeholder="4" /></Form.Item></Col>
              </Row>
              <Form.Item name={['facts', 'intro']} label="Nguồn số liệu / ghi chú"><Input /></Form.Item>
              <Form.Item name="directionsUrl" label="Liên kết “Chỉ đường”" extra="Để trống: tự tạo liên kết Google Maps từ địa chỉ."><Input /></Form.Item>
              <Row gutter={12}>
                <Col span={12}><Form.Item name="facebookUrl" label="Trang Facebook"><Input /></Form.Item></Col>
                <Col span={12}><Form.Item name="zaloOaUrl" label="Zalo OA"><Input /></Form.Item></Col>
              </Row>
            </Card>
            <Card title="Cổng Dịch vụ công" style={{ marginTop: 16 }}>
              <Form.Item name="dvcUrl" label="Liên kết Cổng Dịch vụ công (nộp hồ sơ trực tuyến)"><Input /></Form.Item>
              <Form.Item name="dvcLookupUrl" label="Liên kết tra cứu hồ sơ (để trống = dùng liên kết trên)" extra="Chưa tích hợp API tra cứu theo mã hồ sơ: Mini App mở liên kết này."><Input /></Form.Item>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="Tâm bản đồ">
              <p className="hint" style={{ marginTop: 0 }}>Bấm lên bản đồ hoặc kéo ghim để đặt trung tâm địa bàn. Bản đồ Mini App, gợi ý địa chỉ và bản đồ phản ánh mở ở vị trí này.</p>
              <Form.Item noStyle shouldUpdate>{() => <MapPicker lat={form.getFieldValue('mapCenterLat')} lng={form.getFieldValue('mapCenterLng')} center={[19.8067, 105.7852]} onChange={(a, b) => form.setFieldsValue({ mapCenterLat: Number(a.toFixed(6)), mapCenterLng: Number(b.toFixed(6)) })} />}</Form.Item>
              <Row gutter={12} style={{ marginTop: 12 }}>
                <Col span={8}><Form.Item name="mapCenterLat" label="Vĩ độ"><InputNumber style={{ width: '100%' }} step={0.001} /></Form.Item></Col>
                <Col span={8}><Form.Item name="mapCenterLng" label="Kinh độ"><InputNumber style={{ width: '100%' }} step={0.001} /></Form.Item></Col>
                <Col span={8}><Form.Item name="mapZoom" label="Phóng to"><InputNumber min={3} max={19} style={{ width: '100%' }} /></Form.Item></Col>
              </Row>
              {q.data?.confirmedAt ? <Tag color="green">Đã xác nhận thông tin đơn vị</Tag> : <Tag color="gold">Chưa xác nhận</Tag>}
            </Card>
          </Col>
        </Row>
      </Form>
    </div>
  );
}

function SlaTab() {
  const { q, save } = useSettings();
  const cats = useQuery({ queryKey: ['opts', 'feedback-categories'], queryFn: () => api<any>('/admin/feedback-categories?all=1') });
  const qc = useQueryClient();
  const upd = useMutation({ mutationFn: (c: any) => api(`/admin/feedback-categories/${c.id}`, { method: 'PUT', body: { name: c.name, color: c.color, slaDays: c.slaDays, isPolice: c.isPolice, sortOrder: c.sortOrder, enabled: c.enabled } }), onSuccess: () => { message.success('Đã lưu thời hạn'); qc.invalidateQueries({ queryKey: ['opts'] }); qc.invalidateQueries({ queryKey: ['crud', 'feedback-categories'] }); }, onError: showError });
  const can = useCan();
  if (q.isLoading || cats.isLoading) return <Skeleton active />;
  return (
    <div className="g2">
      <Card title="Thời hạn xử lý theo lĩnh vực" extra={<span className="hint" style={{ margin: 0 }}>Áp dụng cho phản ánh gửi từ nay</span>}>
        {cats.data.items.map((c: any) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
            <span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: c.color, marginRight: 8 }} />{c.name}{c.isPolice ? <Tag style={{ marginLeft: 6 }}>Chuyển Công an</Tag> : null}</span>
            <span><InputNumber min={1} max={60} defaultValue={c.slaDays} disabled={!can('settings', 'edit')} style={{ width: 80 }} onBlur={(e) => { const v = Number(e.target.value); if (v && v !== c.slaDays) upd.mutate({ ...c, slaDays: v }); }} /> ngày</span>
          </div>))}
      </Card>
      <Card title="Tiếp nhận & leo thang">
        <Form layout="vertical" disabled={!can('settings', 'edit')} initialValues={{ receiveHours: q.data.receiveHours, escalateTo: q.data.escalateTo }} onFinish={(v) => save.mutate(v)}>
          <Form.Item name="receiveHours" label="Thời hạn tiếp nhận (giờ làm việc)"><InputNumber min={1} max={72} /></Form.Item>
          <Form.Item name="escalateTo" label="Leo thang khi quá hạn"><Select options={['Báo lãnh đạo UBND phường', 'Báo Văn phòng UBND'].map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={save.isPending}>Lưu</Button>
        </Form>
        <p className="hint" style={{ marginTop: 12 }}>Phản ánh quá hạn tự được đánh dấu và ghi sự kiện “leo thang” trong nhật ký xử lý; chưa gửi thông báo ra ngoài hệ thống.</p>
      </Card>
    </div>
  );
}

function PrivacyTab() {
  const { q, save } = useSettings();
  const can = useCan();
  if (q.isLoading) return <Skeleton active />;
  const p = q.data.privacy ?? {};
  const row = (k: string, label: string, note?: string) => (
    <label key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #F3EEEA', fontWeight: 500 }}>
      <Switch checked={p[k] !== false && (k !== 'retentionEnabled' || !!p[k])} disabled={!can('settings', 'edit') || save.isPending} onChange={(v) => save.mutate({ privacy: { ...p, [k]: v } })} />
      <span>{label}{note ? <div className="hint" style={{ margin: 0 }}>{note}</div> : null}</span>
    </label>
  );
  return (
    <div className="g2">
      <Card title="Bảo vệ dữ liệu cá nhân" extra={<span className="hint" style={{ margin: 0 }}>Theo Luật BVDLCN 2025 và Nghị định 356/2025</span>}>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #F3EEEA' }}><Switch checked disabled /> Không thu số CCCD trên Mini App <span className="hint" style={{ margin: 0 }}>(mặc định; chế độ cũ chỉ bật được ở Quản lý tính năng)</span></label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #F3EEEA' }}><Switch checked disabled /> Không thu ảnh khuôn mặt / sinh trắc học</label>
        {row('anonymousAllowed', 'Cho phép phản ánh ẩn danh', 'Tắt: API từ chối phản ánh ẩn danh')}
        {row('logViews', 'Ghi nhật ký mỗi lần xem chi tiết có dữ liệu cá nhân hoặc xuất dữ liệu', 'Xuất dữ liệu luôn được ghi nhật ký')}
        {row('maskPhone', 'Che SĐT người phản ánh với cán bộ không có quyền Duyệt/Phân công')}
        {row('retentionEnabled', 'Tự xóa dữ liệu phản ánh đã đóng sau 24 tháng', 'Mới là công tắc cấu hình; việc xóa chạy bằng lệnh định kỳ `npm run retention` (chưa tự chạy nền)')}
      </Card>
      <Card title="Đơn vị kiểm soát dữ liệu"><dl className="kv"><dt>Đơn vị</dt><dd>{q.data.placeName ? `UBND phường ${q.data.placeName}` : '—'}</dd><dt>Nơi lưu trữ</dt><dd>[Máy chủ trong nước — cần xác định khi triển khai]</dd><dt>Đầu mối BVDL</dt><dd>[Họ tên, chức vụ — cần cập nhật]</dd></dl></Card>
    </div>
  );
}
