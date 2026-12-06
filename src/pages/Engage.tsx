import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Drawer, Form, Input, Popconfirm, Select, Skeleton, Space, Switch, Table, Tabs, Tag, Upload, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, assetUrl, showError } from '../api';
import { Box, HBars, Kpi, Pill } from '../components/charts';
import { CrudPage, type Field } from '../components/CrudPage';
import { useCan, useFeatures } from '../hooks';

const sort: Field = { name: 'sortOrder', label: 'Thứ tự', type: 'number', width: 80, help: 'Số nhỏ hiển thị trước' };
const enabled: Field = { name: 'enabled', label: 'Hiển thị', type: 'switch', width: 90 };
const placeholderCol = { title: 'Nội dung', dataIndex: 'isPlaceholder', width: 120, render: (v: boolean) => (v ? <Tag color="gold">Giữ chỗ</Tag> : <Tag color="green">Đã cập nhật</Tag>) };
const AGENCY = [{ value: 'UBND', label: 'UBND xã' }, { value: 'CA', label: 'Công an xã' }];

// ---------------- Lịch tiếp dân ----------------
export function Reception() {
  const { on } = useFeatures();
  const can = useCan();
  const appts = useQuery({ queryKey: ['appointments', 'PENDING'], queryFn: () => api<any>('/admin/appointments?pageSize=100'), enabled: on('reception.appointments') });
  const reg = appts.data?.registrations ?? {};
  const sites = { optionsFrom: { resource: 'reception-sites' } };
  const agencyField: Field = { name: 'agency', label: 'Cơ quan', type: 'select', options: AGENCY, width: 130, tableRender: (v) => AGENCY.find((a) => a.value === v)?.label ?? v };
  return (
    <div>
      <div className="page-head"><h2 style={{ display: 'none' }}>Lịch tiếp dân</h2></div>
      <Tabs items={[
        { key: 'leader', label: 'Lãnh đạo tiếp dân định kỳ', children: <CrudPage key="L" resource="reception-schedules" title="Lịch lãnh đạo tiếp dân" filterKey="kind" filterValue="LEADER" defaults={{ kind: 'LEADER', title: 'Lãnh đạo tiếp dân', agency: 'UBND' }}
          hint="Cập nhật thường xuyên. Lịch đã qua ngày sẽ tự ẩn khỏi ứng dụng của người dân."
          extraColumns={on('reception.appointments') ? [{ title: 'Đăng ký', width: 90, render: (_: any, r: any) => <Pill tone="blue">{reg[r.id] ?? 0} đăng ký</Pill> }] : []}
          fields={[agencyField, { name: 'title', label: 'Tiêu đề', required: true }, { name: 'date', label: 'Ngày tiếp', type: 'date', required: true, tableRender: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—') }, { name: 'timeText', label: 'Khung giờ', required: true, placeholder: '08:00 - 10:30', width: 130 }, { name: 'leaderTitle', label: 'Chức vụ người tiếp', inTable: false }, { name: 'leaderName', label: 'Họ tên người tiếp' }, { name: 'siteId', label: 'Địa điểm', type: 'select', ...sites, inTable: false }, { name: 'content', label: 'Ghi chú', type: 'textarea', inTable: false }, enabled]} /> },
        { key: 'regular', label: 'Tiếp dân thường xuyên', children: <CrudPage key="R" resource="reception-schedules" title="Lịch tiếp dân thường xuyên" filterKey="kind" filterValue="REGULAR" defaults={{ kind: 'REGULAR', title: 'Tiếp dân thường xuyên', agency: 'UBND' }}
          hint="Ít thay đổi (ví dụ Thứ 2 - Thứ 6, giờ hành chính)."
          fields={[agencyField, { name: 'title', label: 'Tiêu đề', required: true }, { name: 'daysText', label: 'Ngày tiếp', required: true, placeholder: 'Thứ 2 - Thứ 6' }, { name: 'timeText', label: 'Khung giờ', required: true, placeholder: 'Giờ hành chính' }, { name: 'siteId', label: 'Địa điểm', type: 'select', ...sites, tableRender: (_v, r) => r.site?.name ?? '—' }, { name: 'content', label: 'Ghi chú', type: 'textarea', inTable: false }, enabled]} /> },
        { key: 'sites', label: 'Địa điểm tiếp dân', children: <CrudPage resource="reception-sites" title="Địa điểm tiếp dân" hint="Hiển thị kèm nút Chỉ đường. Công an: trụ sở và các cụm tiếp dân."
          fields={[{ name: 'agency', label: 'Cơ quan', type: 'select', options: AGENCY, width: 130, tableRender: (v) => AGENCY.find((a) => a.value === v)?.label ?? v }, { name: 'name', label: 'Tên địa điểm', required: true }, { name: 'address', label: 'Địa chỉ', required: true }, { name: 'description', label: 'Mô tả', type: 'textarea', inTable: false }, { name: 'directionsUrl', label: 'Liên kết chỉ đường (để trống = tự tạo từ địa chỉ)', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} /> },
        ...(on('reception.appointments') ? [{ key: 'appt', label: <>Lịch hẹn của người dân {appts.data?.items.filter((a: any) => a.status === 'PENDING').length ? <span className="cnt">{appts.data.items.filter((a: any) => a.status === 'PENDING').length}</span> : null}</>, children: <Appointments canApprove={can('reception', 'approve')} /> }] : []),
      ]} />
    </div>
  );
}

function Appointments({ canApprove }: { canApprove: boolean }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appointments', 'PENDING'], queryFn: () => api<any>('/admin/appointments?pageSize=100') });
  const decide = useMutation({ mutationFn: (p: { id: number; status: string }) => api(`/admin/appointments/${p.id}`, { method: 'PATCH', body: { status: p.status } }), onSuccess: (_d, p) => { message.success(p.status === 'CONFIRMED' ? 'Đã xác nhận lịch hẹn' : 'Đã từ chối'); qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); }, onError: showError });
  const tone = (s: string) => (s === 'CONFIRMED' ? 'green' : s === 'REJECTED' ? 'red' : 'amber');
  const lab: any = { PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', REJECTED: 'Từ chối' };
  return (
    <Table<any> rowKey="id" loading={q.isLoading} dataSource={q.data?.items} locale={{ emptyText: 'Chưa có lịch hẹn nào' }} scroll={{ x: 'max-content' }}
      columns={[{ title: 'Nội dung', dataIndex: 'purpose', render: (v) => <b>{v}</b> }, { title: 'Người đặt', dataIndex: 'name' }, { title: 'SĐT (che)', dataIndex: 'phone' },
        { title: 'Thời gian', render: (_, r) => `${dayjs(r.date).format('DD/MM/YYYY')} · ${r.session === 'SANG' ? 'Sáng' : 'Chiều'}` }, { title: 'Tổ dân phố', dataIndex: 'hamlet', render: (v) => v || '—' },
        { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Pill tone={tone(v) as any}>{lab[v]}</Pill> },
        { title: '', render: (_, r) => (r.status === 'PENDING' && canApprove ? <Space><Button size="small" type="primary" onClick={() => decide.mutate({ id: r.id, status: 'CONFIRMED' })}>Xác nhận</Button><Button size="small" onClick={() => decide.mutate({ id: r.id, status: 'REJECTED' })}>Từ chối</Button></Space> : null) }]} />
  );
}

// ---------------- Thủ tục hành chính ----------------
export function Procedures() {
  const { on } = useFeatures();
  return (
    <Tabs items={[
      ...(on('procedures.qa') ? [{ key: 'qa', label: 'Hỏi đáp dịch vụ công', children: <Questions /> }] : []),
      { key: 'list', label: 'Thủ tục hiển thị trên Mini App', children: <CrudPage resource="services" title="Thủ tục hành chính" modalWidth={800}
        hint="Chọn thủ tục hiển thị và thứ tự. Nội dung chi tiết nhập tay (chưa đồng bộ tự động từ Cổng Dịch vụ công). Có “Đường dẫn” mà chưa tải QR riêng thì Mini App tự tạo QR từ đường dẫn."
        fields={[
          { name: 'name', label: 'Tên thủ tục', required: true }, { name: 'field', label: 'Lĩnh vực', placeholder: 'Hộ tịch, Đất đai – xây dựng…', width: 150 }, { name: 'summary', label: 'Tóm tắt (hiện ở danh sách)', inTable: false },
          { name: 'agency', label: 'Nơi nộp', inTable: false }, { name: 'duration', label: 'Thời gian giải quyết', inTable: false }, { name: 'fee', label: 'Lệ phí', inTable: false },
          { name: 'requirements', label: 'Thành phần hồ sơ', type: 'textarea', inTable: false }, { name: 'description', label: 'Mô tả thêm', type: 'textarea', inTable: false },
          { name: 'url', label: 'Đường dẫn nộp trực tuyến', help: 'Ví dụ https://dichvucong.gov.vn/…', tableRender: (v) => (v ? 'Có' : <Tag>Mặc định Cổng DVC</Tag>) },
          { name: 'qrUrl', label: 'Ảnh mã QR riêng (tùy chọn)', type: 'image', inTable: false },
          { name: 'icon', label: 'Biểu tượng', inTable: false, help: 'file, baby, heart, house, store…' },
          { name: 'color', label: 'Màu biểu tượng', type: 'select', inTable: false, options: ['green', 'orange', 'purple', 'blue', 'red'].map((c) => ({ value: c, label: c })) }, sort, enabled]} extraColumns={[placeholderCol]} /> },
    ]} />
  );
}

function Questions() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<string>();
  const [cur, setCur] = useState<any>(null);
  const [ans, setAns] = useState('');
  const [pub, setPub] = useState(true);
  const can = useCan();
  const q = useQuery({ queryKey: ['questions', status], queryFn: () => api<any>(`/admin/questions${status ? `?status=${status}` : ''}`) });
  const save = useMutation({ mutationFn: () => api(`/admin/questions/${cur.id}`, { method: 'PUT', body: { answer: ans, isPublic: pub } }), onSuccess: () => { message.success('Đã gửi câu trả lời'); setCur(null); qc.invalidateQueries({ queryKey: ['questions'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); }, onError: showError });
  return (
    <div>
      <Space style={{ marginBottom: 12 }}><Select allowClear placeholder="Tất cả" style={{ width: 180 }} value={status} onChange={setStatus} options={[{ value: 'PENDING', label: 'Chưa trả lời' }, { value: 'ANSWERED', label: 'Đã trả lời' }]} /></Space>
      <Table<any> rowKey="id" loading={q.isLoading} dataSource={q.data?.items} locale={{ emptyText: 'Chưa có câu hỏi nào' }}
        columns={[{ title: 'Câu hỏi', dataIndex: 'question', render: (v) => <b>{v}</b> }, { title: 'Lĩnh vực', dataIndex: 'field', render: (v) => v || '—' }, { title: 'Ngày', dataIndex: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
          { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Pill tone={v === 'ANSWERED' ? 'green' : 'amber'}>{v === 'ANSWERED' ? 'Đã trả lời' : 'Chưa trả lời'}</Pill> },
          { title: '', render: (_, r) => <Button size="small" type={r.status === 'ANSWERED' ? 'default' : 'primary'} onClick={() => { setCur(r); setAns(r.answer); setPub(r.isPublic || r.status !== 'ANSWERED'); }}>{r.status === 'ANSWERED' ? 'Xem' : 'Trả lời'}</Button> }]} />
      <Drawer open={!!cur} onClose={() => setCur(null)} title="Trả lời câu hỏi" width={520} destroyOnClose
        footer={can('procedures', 'edit') ? <Space style={{ float: 'right' }}><Button onClick={() => setCur(null)}>Hủy</Button><Button type="primary" loading={save.isPending} disabled={!ans.trim()} onClick={() => save.mutate()}>Gửi trả lời</Button></Space> : null}>
        {cur ? <div><div className="hint">{cur.field} · {dayjs(cur.createdAt).format('DD/MM/YYYY')}</div><p style={{ fontWeight: 600 }}>{cur.question}</p>
          <label className="hint">Câu trả lời</label><Input.TextArea rows={7} value={ans} onChange={(e) => setAns(e.target.value)} />
          <p style={{ marginTop: 12 }}><Switch checked={pub} onChange={setPub} /> Công khai câu hỏi (ẩn thông tin người hỏi)</p></div> : null}
      </Drawer>
    </div>
  );
}

// ---------------- Ý kiến & đánh giá ----------------
export function Ratings() {
  const q = useQuery({ queryKey: ['ratings'], queryFn: () => api<any>('/admin/ratings/summary') });
  if (q.isLoading || !q.data) return <Skeleton active />;
  const r = q.data;
  const max = Math.max(1, ...r.distribution.map((d: any) => d.count));
  return (
    <div className="g3">
      <Box title="Điểm hài lòng trung bình" sub="30 ngày gần nhất">
        <div style={{ fontSize: 42, fontWeight: 800, color: 'var(--amber)' }}>{r.count ? `${String(r.avg).replace('.', ',')} ★` : '—'}</div>
        <div className="hint">Từ {r.count} đánh giá</div>
        <HBars items={r.distribution.map((d: any) => ({ n: `${d.stars} sao`, v: d.count, c: '#F5B301' }))} max={max} />
      </Box>
      <Box title="Theo lĩnh vực">{r.byField.length ? <HBars items={r.byField.map((f: any) => ({ n: f.name, v: f.avg, c: 'var(--green)' }))} max={5} /> : <p className="hint">Chưa có đánh giá theo lĩnh vực.</p>}</Box>
      <Box title="Góp ý gần đây">{r.recent.length ? r.recent.map((x: any) => <div key={x.id} style={{ padding: '8px 0', borderBottom: '1px solid #F3EEEA' }}>“{x.comment}” <span className="hint">· {x.stars}★ {x.field}</span></div>) : <p className="hint">Chưa có góp ý.</p>}</Box>
    </div>
  );
}

// ---------------- Cam kết ----------------
const PLEDGE_FILE_MAX = 10 * 1024 * 1024;
function PledgeFileCell({ row }: { row: any }) {
  const qc = useQueryClient();
  const can = useCan();
  const [busy, setBusy] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['crud', 'pledge-templates'] }); qc.invalidateQueries({ queryKey: ['pledge-summary'] }); };
  const upload = async (file: File) => {
    if (!/.(pdf|docx)$/i.test(file.name)) { message.error('Chỉ nhận tệp PDF hoặc Word (.docx)'); return; }
    if (file.size > PLEDGE_FILE_MAX) { message.error('Tệp quá lớn, tối đa 10MB'); return; }
    setBusy(true);
    try { const fd = new FormData(); fd.append('file', file); await api(`/admin/pledges/${row.id}/document`, { method: 'POST', form: fd }); message.success('Đã tải tệp lên'); refresh(); } catch (e) { showError(e); } finally { setBusy(false); }
  };
  const remove = async () => { try { await api(`/admin/pledges/${row.id}/document`, { method: 'DELETE' }); message.success('Đã gỡ tệp'); refresh(); } catch (e) { showError(e); } };
  return (
    <Space direction="vertical" size={4}>
      {row.fileName ? <a href={assetUrl(row.fileUrl)} target="_blank" rel="noreferrer">{row.fileName}</a> : <span className="hint" style={{ margin: 0 }}>Chưa có tệp</span>}
      {can('pledges', 'edit') ? (
        <Space size={6}>
          <Upload accept=".pdf,.docx" showUploadList={false} beforeUpload={(f) => { upload(f); return false; }}><Button size="small" loading={busy}>{row.fileName ? 'Thay tệp' : 'Tải PDF/Word'}</Button></Upload>
          {row.fileName ? <Popconfirm title="Gỡ tệp cam kết này?" okText="Gỡ" cancelText="Hủy" onConfirm={remove}><Button size="small" danger>Gỡ</Button></Popconfirm> : null}
        </Space>
      ) : null}
    </Space>
  );
}

export function Pledges() {
  const can = useCan();
  const q = useQuery({ queryKey: ['pledge-summary'], queryFn: () => api<any>('/admin/pledges/summary') });
  const [sel, setSel] = useState<any>(null);
  const sig = useQuery({ queryKey: ['pledge-sigs', sel?.id], enabled: !!sel, queryFn: () => api<any>(`/admin/pledges/${sel.id}/signatures`) });
  return (
    <div>
      <div className="g4">{(q.data?.items ?? []).map((p: any) => (
        <Box key={p.id}><b>{p.title}</b><div className="hint" style={{ margin: '2px 0' }}>{p.audience}</div><div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{p.signed.toLocaleString('vi')}</div><div className="hint" style={{ margin: 0 }}>bản đã ký</div>
          {can('pledges', 'export') ? <Button size="small" style={{ marginTop: 8 }} onClick={() => setSel(p)}>Xem danh sách</Button> : null}</Box>))}</div>
      <Alert className="mt" type="success" showIcon style={{ margin: '14px 0' }} message="Bản cam kết chỉ gồm họ tên, địa chỉ và chữ ký (lấy từ thông tin cá nhân của người dân). Không thu số CCCD, không chụp ảnh khuôn mặt. Xem danh sách có ghi nhật ký." />
      <CrudPage resource="pledge-templates" title="Mẫu cam kết" hint="Soạn nội dung hoặc tải lên tệp PDF/Word (.docx, tối đa 10MB). Người dân đọc nội dung ngay trong Mini App trước khi ký."
        fields={[{ name: 'title', label: 'Tên cam kết', required: true }, { name: 'audience', label: 'Đối tượng', placeholder: 'Hộ kinh doanh mặt phố…' }, { name: 'content', label: 'Nội dung cam kết', type: 'textarea', inTable: false }, { name: 'icon', label: 'Biểu tượng', inTable: false, help: 'store, sparkle, car, flame, pen' }, sort, enabled]} extraColumns={[{ title: 'Tệp cam kết', dataIndex: 'fileName', width: 220, render: (_v: unknown, r: any) => <PledgeFileCell row={r} /> }, placeholderCol]} />
      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.title} width={560} destroyOnClose>
        <Table size="small" rowKey="id" loading={sig.isLoading} dataSource={sig.data?.items} pagination={{ pageSize: 20 }} columns={[{ title: 'Họ tên', dataIndex: 'name' }, { title: 'Địa chỉ', dataIndex: 'address', ellipsis: true },
          { title: 'Chữ ký', dataIndex: 'signature', render: (v) => (v ? <img src={assetUrl(v)} alt="chữ ký" style={{ height: 28 }} /> : '—') }, { title: 'Ngày', dataIndex: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') }]} />
      </Drawer>
    </div>
  );
}

// ---------------- Broadcast ----------------
export function Broadcast() {
  const qc = useQueryClient();
  const can = useCan();
  const [sp, setSp] = useSearchParams();
  const [form] = Form.useForm();
  const q = useQuery({ queryKey: ['broadcasts'], queryFn: () => api<any>('/admin/broadcasts') });
  const hams = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })) });
  useEffect(() => { if (sp.get('new') === '1') { sp.delete('new'); setSp(sp, { replace: true }); document.getElementById('bc-title')?.focus(); } }, []);
  const send = useMutation({ mutationFn: (v: any) => api('/admin/broadcasts', { method: 'POST', body: v }), onSuccess: (_d, v: any) => { message.success(v.sendNow ? 'Đã gửi thông báo' : v.scheduledAt ? 'Đã lên lịch gửi' : 'Đã lưu nháp'); form.resetFields(); qc.invalidateQueries({ queryKey: ['broadcasts'] }); }, onError: showError });
  const sendNow = useMutation({ mutationFn: (id: number) => api(`/admin/broadcasts/${id}/send`, { method: 'POST' }), onSuccess: () => { message.success('Đã gửi'); qc.invalidateQueries({ queryKey: ['broadcasts'] }); }, onError: showError });
  const del = useMutation({ mutationFn: (id: number) => api(`/admin/broadcasts/${id}`, { method: 'DELETE' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['broadcasts'] }), onError: showError });
  const lab: any = { DRAFT: ['Bản nháp', ''], SCHEDULED: ['Đã hẹn giờ', 'amber'], SENT: ['Đã gửi', 'green'] };
  return (
    <div className="g21">
      <Box title="Thông báo" sub={q.data?.note}>
        <Table<any> size="small" rowKey="id" loading={q.isLoading} dataSource={q.data?.items} pagination={{ pageSize: 10 }} locale={{ emptyText: 'Chưa có thông báo nào' }} scroll={{ x: 'max-content' }}
          columns={[{ title: 'Tiêu đề', dataIndex: 'title', render: (v) => <b>{v}</b> }, { title: 'Đối tượng', dataIndex: 'target' },
            { title: 'Thời gian', render: (_, r) => <span className="hint" style={{ margin: 0 }}>{r.sentAt ? dayjs(r.sentAt).format('DD/MM/YYYY HH:mm') : r.scheduledAt ? `Hẹn ${dayjs(r.scheduledAt).format('DD/MM HH:mm')}` : '—'}</span> },
            { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Pill tone={lab[v][1]}>{lab[v][0]}</Pill> }, { title: 'Người nhận', dataIndex: 'recipients', render: (v, r) => (r.status === 'SENT' ? v.toLocaleString('vi') : '—') },
            { title: 'Tỷ lệ mở', render: (_, r) => (r.status === 'SENT' && r.recipients ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="progress" style={{ width: 70 }}><i style={{ width: `${Math.min(100, (r.opened / r.recipients) * 100)}%`, background: 'var(--blue)' }} /></div><span className="hint" style={{ margin: 0 }}>{Math.round((r.opened / r.recipients) * 100)}%</span></div> : '—') },
            { title: '', render: (_, r) => (r.status !== 'SENT' ? <Space>{can('broadcast', 'approve') ? <Button size="small" type="primary" onClick={() => sendNow.mutate(r.id)}>Gửi</Button> : null}{can('broadcast', 'edit') ? <Button size="small" danger onClick={() => del.mutate(r.id)}>Xóa</Button> : null}</Space> : null) }]} />
      </Box>
      {can('broadcast', 'create') ? (
        <Box title="Soạn thông báo mới">
          <Form form={form} layout="vertical" onFinish={(v) => send.mutate({ title: v.title, content: v.content, targetHamletId: v.targetHamletId ?? null, scheduledAt: v.scheduledAt ? v.scheduledAt.toISOString() : null, sendNow: v.mode === 'now' })} initialValues={{ mode: 'draft' }}>
            <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề' }]}><Input id="bc-title" placeholder="VD: Lịch cắt điện khu vực…" /></Form.Item>
            <Form.Item name="targetHamletId" label="Gửi tới"><Select allowClear placeholder={`Toàn xã (${(q.data?.totalCitizens ?? 0).toLocaleString('vi')} tài khoản)`} showSearch optionFilterProp="label" options={hams.data?.items.map((h: any) => ({ value: h.id, label: `TDP ${h.name}` }))} /></Form.Item>
            <Form.Item name="content" label="Nội dung" rules={[{ required: true, message: 'Nhập nội dung' }]}><Input.TextArea rows={5} /></Form.Item>
            <Form.Item name="mode" label="Hình thức"><Select options={[{ value: 'draft', label: 'Lưu nháp' }, { value: 'now', label: 'Gửi ngay', disabled: !can('broadcast', 'approve') }, { value: 'schedule', label: 'Hẹn giờ gửi', disabled: !can('broadcast', 'approve') }]} /></Form.Item>
            <Form.Item noStyle shouldUpdate>{() => form.getFieldValue('mode') === 'schedule' ? <Form.Item name="scheduledAt" label="Thời điểm gửi" rules={[{ required: true, message: 'Chọn thời điểm' }]}>{(<DateTimeInput />) as any}</Form.Item> : null}</Form.Item>
            <Button type="primary" htmlType="submit" loading={send.isPending}>Lưu / gửi thông báo</Button>
          </Form>
        </Box>) : null}
    </div>
  );
}
import { DatePicker } from 'antd';
const DateTimeInput = (p: any) => <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} {...p} />;
