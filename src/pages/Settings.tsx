import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Form, Input, InputNumber, Row, Select, Skeleton, Tag, message } from 'antd';
import { useEffect } from 'react';
import { api, showError } from '../api';
import { ImageUpload } from '../components/ImageUpload';
import { MapPicker } from '../components/MapPicker';

export function Settings() {
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const q = useQuery({ queryKey: ['settings'], queryFn: () => api<any>('/admin/settings') });
  useEffect(() => { if (q.data) form.setFieldsValue(q.data); }, [q.data]);
  const save = useMutation({ mutationFn: (v: any) => api('/admin/settings', { method: 'PUT', body: v }), onSuccess: () => { message.success('Đã lưu cấu hình đơn vị'); qc.invalidateQueries(); }, onError: showError });
  if (q.isLoading) return <Skeleton active />;
  const placeholder = !q.data?.confirmedAt;
  return (
    <div>
      <div className="page-head"><h2>Cấu hình đơn vị</h2><Button type="primary" size="large" loading={save.isPending} onClick={() => form.validateFields().then((v) => save.mutate(v)).catch(() => message.warning('Vui lòng kiểm tra các ô báo lỗi'))}>Lưu cấu hình</Button></div>
      {placeholder ? <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="Thông tin đơn vị vẫn là giữ chỗ" description="Nhập tên xã/phường, địa chỉ, số điện thoại trực ban thật rồi bấm “Lưu cấu hình”. Tên đơn vị sẽ tự đổi trên toàn bộ ứng dụng." /> : null}
      <Form form={form} layout="vertical" requiredMark="optional">
        <Row gutter={16}>
          <Col xs={24} lg={14}>
            <Card title="Thông tin đơn vị" style={{ marginBottom: 16 }}>
              <Row gutter={12}>
                <Col span={8}><Form.Item name="unitType" label="Loại đơn vị" rules={[{ required: true }]}><Select options={[{ value: 'XA', label: 'Xã' }, { value: 'PHUONG', label: 'Phường' }, { value: 'THI_TRAN', label: 'Thị trấn' }]} /></Form.Item></Col>
                <Col span={16}><Form.Item name="placeName" label="Tên xã/phường" extra="Chỉ nhập tên địa danh. Tên đầy đủ sẽ là “Công an xã …”." rules={[{ required: true, message: 'Vui lòng nhập tên' }]}><Input /></Form.Item></Col>
              </Row>
              <Form.Item name="address" label="Địa chỉ trụ sở" rules={[{ required: true, message: 'Vui lòng nhập địa chỉ' }]}><Input /></Form.Item>
              <Row gutter={12}>
                <Col span={12}><Form.Item name="hotline" label="Số điện thoại trực ban (hotline)" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}><Input /></Form.Item></Col>
                <Col span={12}><Form.Item name="primaryColor" label="Màu chủ đạo" extra="Dạng #RRGGBB, ví dụ #1B5BA8" rules={[{ required: true, pattern: /^#[0-9a-fA-F]{6}$/, message: 'Màu dạng #RRGGBB' }]}><Input addonBefore={<Form.Item name="primaryColor" noStyle><input type="color" aria-label="Chọn màu" style={{ width: 28, height: 22, border: 0, padding: 0, background: 'none' }} /></Form.Item>} /></Form.Item></Col>
              </Row>
              <Form.Item name="slogan" label="Khẩu hiệu"><Input /></Form.Item>
              <Form.Item name="workingHours" label="Giờ làm việc"><Input /></Form.Item>
              <Form.Item name="logoUrl" label="Logo / huy hiệu" extra="Thay bằng tài sản hợp lệ của đơn vị."><ImageUpload /></Form.Item>
            </Card>
            <Card title="Trang “Địa chỉ” trong Cổng thông tin số">
              <Form.Item name="addressIntro" label="Giới thiệu ngắn"><Input.TextArea rows={4} maxLength={4000} showCount /></Form.Item>
              <Form.Item name="directionsUrl" label="Liên kết “Chỉ đường”" extra="Để trống: hệ thống tự tạo liên kết Google Maps từ địa chỉ."><Input /></Form.Item>
              <Row gutter={12}>
                <Col span={12}><Form.Item name="facebookUrl" label="Trang Facebook"><Input placeholder="https://facebook.com/…" /></Form.Item></Col>
                <Col span={12}><Form.Item name="zaloOaUrl" label="Zalo OA"><Input placeholder="https://zalo.me/…" /></Form.Item></Col>
              </Row>
              <p className="hint">Mã QR Facebook/Zalo OA được tạo tự động từ liên kết.</p>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="Tâm bản đồ (Cảnh sát khu vực)">
              <p className="hint" style={{ marginTop: 0 }}>Bấm lên bản đồ hoặc kéo ghim để đặt trung tâm địa bàn. Bản đồ trong ứng dụng sẽ mở ở vị trí này.</p>
              <Form.Item noStyle shouldUpdate>{() => <MapPicker lat={form.getFieldValue('mapCenterLat')} lng={form.getFieldValue('mapCenterLng')} center={[21.0285, 105.8542]} onChange={(a, b) => form.setFieldsValue({ mapCenterLat: Number(a.toFixed(6)), mapCenterLng: Number(b.toFixed(6)) })} />}</Form.Item>
              <Row gutter={12} style={{ marginTop: 12 }}>
                <Col span={8}><Form.Item name="mapCenterLat" label="Vĩ độ"><InputNumber style={{ width: '100%' }} step={0.001} /></Form.Item></Col>
                <Col span={8}><Form.Item name="mapCenterLng" label="Kinh độ"><InputNumber style={{ width: '100%' }} step={0.001} /></Form.Item></Col>
                <Col span={8}><Form.Item name="mapZoom" label="Mức phóng to"><InputNumber min={3} max={19} style={{ width: '100%' }} /></Form.Item></Col>
              </Row>
              {q.data?.confirmedAt ? <Tag color="green">Đã xác nhận thông tin đơn vị</Tag> : <Tag color="gold">Chưa xác nhận</Tag>}
            </Card>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
