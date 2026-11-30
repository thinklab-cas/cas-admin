import { DownloadOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FEEDBACK_STATUS_LABEL, FEEDBACK_STATUSES, type FeedbackStatus } from '@cas/shared';
import { Alert, Button, DatePicker, Descriptions, Drawer, Form, Image, Input, Select, Skeleton, Space, Table, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, assetUrl, download, showError } from '../api';

const color: Record<string, string> = { NEW: 'red', PROCESSING: 'orange', REPLIED: 'green', CLOSED: 'default' };

function Detail({ id, onClose }: { id: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const q = useQuery({ queryKey: ['feedback', id], queryFn: () => api<any>(`/admin/feedbacks/${id}`) });
  useEffect(() => { if (q.data) form.setFieldsValue({ internalNote: q.data.internalNote, replyContent: q.data.replyContent }); }, [q.data]);
  const save = useMutation({
    mutationFn: (b: any) => api(`/admin/feedbacks/${id}`, { method: 'PATCH', body: b }),
    onSuccess: () => { message.success('Đã cập nhật'); qc.invalidateQueries({ queryKey: ['feedback'] }); qc.invalidateQueries({ queryKey: ['feedbacks'] }); },
    onError: showError,
  });
  const d = q.data;
  return (
    <Drawer open width={680} onClose={onClose} title={d ? `${d.code} — ${d.title}` : 'Chi tiết phản ánh'} destroyOnHidden>
      {!d ? <Skeleton active /> : (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Trạng thái"><Tag color={color[d.status]}>{FEEDBACK_STATUS_LABEL[d.status as FeedbackStatus]}</Tag></Descriptions.Item>
            <Descriptions.Item label="Thời gian gửi">{dayjs(d.createdAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="Loại">{d.category || '—'}</Descriptions.Item>
            <Descriptions.Item label="Địa điểm">{d.location}{d.lat != null ? <a style={{ marginLeft: 8 }} target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${d.lat},${d.lng}`}>Xem vị trí GPS</a> : null}</Descriptions.Item>
            <Descriptions.Item label="Nội dung"><div style={{ whiteSpace: 'pre-wrap' }}>{d.content}</div></Descriptions.Item>
            <Descriptions.Item label="Người gửi">
              {d.submitter.anonymous ? <span>Ẩn danh (người dân chọn không công khai) — Tổ dân cư: {d.submitter.hamlet || '—'}</span> : <div>{d.submitter.fullName} · {d.submitter.phone}<br />CCCD: {d.submitter.nationalId} · {d.submitter.hamlet}<br />{d.submitter.address}</div>}
            </Descriptions.Item>
          </Descriptions>
          {d.attachments.length ? <Image.PreviewGroup><Space wrap>{d.attachments.map((u: string) => <Image key={u} src={assetUrl(u)} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 8 }} />)}</Space></Image.PreviewGroup> : <span className="hint">Không có ảnh đính kèm.</span>}
          <Form form={form} layout="vertical">
            <Form.Item name="internalNote" label="Ghi chú nội bộ (người dân không thấy)"><Input.TextArea rows={3} maxLength={3000} /></Form.Item>
            <Form.Item name="replyContent" label="Phản hồi cho người dân" extra="Người dân sẽ thấy nội dung này trong mục Cá nhân › Phản ánh đã gửi."><Input.TextArea rows={4} maxLength={5000} showCount /></Form.Item>
          </Form>
          {d.status === 'CLOSED' ? <Alert type="info" showIcon message="Phản ánh đã đóng. Có thể mở lại bằng nút “Xử lý lại”." /> : null}
          <Space wrap>
            <Button onClick={() => save.mutate(form.getFieldsValue())} loading={save.isPending}>Lưu ghi chú / phản hồi</Button>
            {d.nextStatuses.includes('PROCESSING') ? <Button onClick={() => save.mutate({ ...form.getFieldsValue(), status: 'PROCESSING' })}>{d.status === 'NEW' ? 'Bắt đầu xử lý' : 'Xử lý lại'}</Button> : null}
            {d.nextStatuses.includes('REPLIED') ? <Button type="primary" onClick={() => save.mutate({ ...form.getFieldsValue(), status: 'REPLIED' })}>Gửi phản hồi (Đã trả lời)</Button> : null}
            {d.nextStatuses.includes('CLOSED') ? <Button danger onClick={() => save.mutate({ ...form.getFieldsValue(), status: 'CLOSED' })}>Đóng phản ánh</Button> : null}
          </Space>
        </Space>)}
    </Drawer>
  );
}

export function Feedback() {
  const [sp, setSp] = useSearchParams();
  const [f, setF] = useState<{ status?: string; hamletId?: number; q?: string; range?: [any, any] | null }>({});
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(sp.get('open') ? Number(sp.get('open')) : null);
  const qs = new URLSearchParams({ page: String(page), pageSize: '20', ...(f.status ? { status: f.status } : {}), ...(f.hamletId ? { hamletId: String(f.hamletId) } : {}), ...(f.q ? { q: f.q } : {}), ...(f.range?.[0] ? { from: f.range[0].format('YYYY-MM-DD') } : {}), ...(f.range?.[1] ? { to: f.range[1].format('YYYY-MM-DD') } : {}) });
  const list = useQuery({ queryKey: ['feedbacks', qs.toString()], queryFn: () => api<any>(`/admin/feedbacks?${qs}`) });
  const hamlets = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })) });
  return (
    <div>
      <div className="page-head"><h2>Phản ánh góp ý</h2>
        <Button icon={<DownloadOutlined />} onClick={() => download(`/admin/feedbacks/export.xlsx?${qs}`, 'phan-anh.xlsx').catch(showError)}>Xuất Excel</Button></div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select allowClear placeholder="Trạng thái" style={{ width: 160 }} options={FEEDBACK_STATUSES.map((s) => ({ value: s, label: FEEDBACK_STATUS_LABEL[s] }))} onChange={(v) => { setF({ ...f, status: v }); setPage(1); }} />
        <Select allowClear showSearch optionFilterProp="label" placeholder="Tổ dân cư" style={{ width: 180 }} options={hamlets.data?.items.map((h: any) => ({ value: h.id, label: h.name }))} onChange={(v) => { setF({ ...f, hamletId: v }); setPage(1); }} />
        <DatePicker.RangePicker format="DD/MM/YYYY" placeholder={['Từ ngày', 'Đến ngày']} onChange={(r) => { setF({ ...f, range: r as any }); setPage(1); }} />
        <Input.Search allowClear placeholder="Tìm theo tiêu đề hoặc mã" style={{ width: 240 }} onSearch={(v) => { setF({ ...f, q: v }); setPage(1); }} />
      </Space>
      <Table<any> rowKey="id" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Chưa có phản ánh nào phù hợp bộ lọc.' }}
        pagination={{ current: page, pageSize: 20, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false, showTotal: (t) => `${t} phản ánh` }}
        onRow={(r: any) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Mã', dataIndex: 'code', width: 170 },
          { title: 'Tiêu đề', dataIndex: 'title', ellipsis: true },
          { title: 'Loại', dataIndex: 'category', width: 160 },
          { title: 'Tổ dân cư', dataIndex: 'hamlet', width: 140 },
          { title: 'Người gửi', dataIndex: 'isAnonymous', width: 100, render: (v) => (v ? 'Ẩn danh' : 'Công khai') },
          { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (v: FeedbackStatus) => <Tag color={color[v]}>{FEEDBACK_STATUS_LABEL[v]}</Tag> },
          { title: 'Thời gian', dataIndex: 'createdAt', width: 150, render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm') },
        ]} />
      {open ? <Detail id={open} onClose={() => { setOpen(null); sp.delete('open'); setSp(sp); }} /> : null}
    </div>
  );
}
