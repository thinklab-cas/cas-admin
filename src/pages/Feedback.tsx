import { DownloadOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FEEDBACK_STATUSES, FEEDBACK_STATUS_COLOR, FEEDBACK_STATUS_LABEL, PRIORITIES, PRIORITY_LABEL, type FeedbackStatus } from '@cas/shared';
import { AutoComplete, Button, Drawer, Image, Input, Modal, Select, Skeleton, Space, Table, Tabs, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, assetUrl, download, showError } from '../api';
import { Pill } from '../components/charts';
import { useCan, useFeatures } from '../hooks';

const prTone = (p: string) => (p === 'URGENT' ? 'red' : p === 'PRIORITY' ? 'amber' : '');
const fmt = (v: string) => dayjs(v).format('DD/MM/YYYY HH:mm');
const EV_LABEL: Record<string, string> = { created: 'Người dân gửi phản ánh', status: 'Trạng thái', assigned: 'Phân công', priority: 'Mức độ', category: 'Lĩnh vực', reply: 'Phản hồi', note: 'Ghi chú', escalated: 'Leo thang', remind: 'Nhắc việc' };

export function Feedback() {
  const [sp, setSp] = useSearchParams();
  const can = useCan();
  const { on } = useFeatures();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<number | null>(Number(sp.get('open')) || null);
  const status = sp.get('status') ?? '';
  const late = sp.get('late') === '1';
  const categoryId = sp.get('categoryId') ?? '';
  const hamletId = sp.get('hamletId') ?? '';
  const priority = sp.get('priority') ?? '';
  const set = (k: string, v?: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setPage(1); setSp(n, { replace: true }); };
  const tab = (s: string, l = false) => { const n = new URLSearchParams(sp); n.delete('status'); n.delete('late'); if (s) n.set('status', s); if (l) n.set('late', '1'); setPage(1); setSp(n, { replace: true }); };
  const qs = `page=${page}&pageSize=20${status ? `&status=${status}` : ''}${late ? '&late=1' : ''}${categoryId ? `&categoryId=${categoryId}` : ''}${hamletId ? `&hamletId=${hamletId}` : ''}${priority ? `&priority=${priority}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const list = useQuery({ queryKey: ['feedbacks', qs], queryFn: () => api<any>(`/admin/feedbacks?${qs}`) });
  const counts = useQuery({ queryKey: ['feedback-counts'], queryFn: () => api<any>('/admin/feedbacks/counts') });
  const cats = useQuery({ queryKey: ['opts', 'feedback-categories'], queryFn: () => api<any>('/admin/feedback-categories?all=1').catch(() => ({ items: [] })) });
  const hams = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })), enabled: can('hamlets') });
  const c = counts.data ?? {};
  const tabKey = late ? 'late' : status || 'all';
  return (
    <div>
      <Tabs activeKey={tabKey} onChange={(k) => (k === 'all' ? tab('') : k === 'late' ? tab('', true) : tab(k))}
        items={[{ key: 'all', label: <>Tất cả <span className="hint">{c.total ?? ''}</span></> },
          ...FEEDBACK_STATUSES.filter((s) => s !== 'CLOSED').map((s) => ({ key: s, label: <>{FEEDBACK_STATUS_LABEL[s]} <span className="hint">{c[s] ?? 0}</span></> })),
          { key: 'late', label: <span style={{ color: 'var(--red)' }}>Quá hạn {c.late ?? 0}</span> }]} />
      <Space wrap style={{ marginBottom: 12 }}>
        <Input.Search allowClear placeholder="Tìm mã, tiêu đề, nội dung" style={{ width: 240 }} onSearch={(v) => { setQ(v); setPage(1); }} />
        <Select allowClear placeholder="Tất cả lĩnh vực" style={{ width: 190 }} value={categoryId ? Number(categoryId) : undefined} onChange={(v) => set('categoryId', v ? String(v) : undefined)} options={cats.data?.items.map((x: any) => ({ value: x.id, label: x.name }))} />
        {can('hamlets') ? <Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả tổ dân phố" style={{ width: 190 }} value={hamletId ? Number(hamletId) : undefined} onChange={(v) => set('hamletId', v ? String(v) : undefined)} options={hams.data?.items.map((x: any) => ({ value: x.id, label: x.name }))} /> : null}
        <Select allowClear placeholder="Mức độ" style={{ width: 140 }} value={priority || undefined} onChange={(v) => set('priority', v)} options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} />
        {can('feedback', 'export') ? <Button icon={<DownloadOutlined />} onClick={() => download(`/admin/feedbacks/export.xlsx?${qs.replace(/page=\d+&pageSize=\d+&?/, '')}`, 'phan-anh.xlsx').catch(showError)}>Xuất Excel</Button> : null}
        {on('feedback.sla') && can('settings') ? <Button href="/settings?tab=sla">Thiết lập thời hạn & leo thang</Button> : null}
      </Space>
      <Table<any> rowKey="id" size="middle" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Không có phản ánh phù hợp' }}
        onRow={(r) => ({ onClick: () => setOpenId(r.id), className: 'clickable' })}
        pagination={{ current: page, pageSize: 20, total: list.data?.total ?? 0, onChange: setPage, showSizeChanger: false, showTotal: (t) => `${t} phản ánh` }}
        columns={[
          { title: 'Mã', dataIndex: 'code', render: (v) => <span className="hint" style={{ margin: 0 }}>{v}</span> },
          { title: 'Tiêu đề', dataIndex: 'title', render: (v, r) => <span><b>{v}</b>{r.isAnonymous ? <> <Pill>Ẩn danh</Pill></> : null}{r.images ? <span className="hint"> · {r.images} ảnh</span> : null}</span> },
          { title: 'Lĩnh vực', dataIndex: 'category', render: (v) => (v ? <span className="pill" style={{ background: `${v.color}1a`, color: v.color }}>{v.name}</span> : '—') },
          { title: 'Tổ dân phố', dataIndex: 'hamlet', render: (v) => v || '—' },
          { title: 'Mức độ', dataIndex: 'priority', render: (v) => <Pill tone={prTone(v) as any}>{PRIORITY_LABEL[v as keyof typeof PRIORITY_LABEL]}</Pill> },
          { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Pill tone={FEEDBACK_STATUS_COLOR[v as FeedbackStatus] === 'default' ? '' : (({ amber: 'amber', blue: 'blue', purple: 'purple', teal: 'teal', green: 'green' } as any)[FEEDBACK_STATUS_COLOR[v as FeedbackStatus]])}>{FEEDBACK_STATUS_LABEL[v as FeedbackStatus]}</Pill> },
          { title: 'Chủ trì', dataIndex: 'leadUnit', render: (v) => v || '—' },
          { title: 'Tạo lúc', dataIndex: 'createdAt', render: (v) => <span className="hint" style={{ margin: 0 }}>{dayjs(v).format('DD/MM/YYYY')}</span> },
          { title: 'Hạn xử lý', dataIndex: 'dueAt', render: (v, r) => (['REPLIED', 'CLOSED'].includes(r.status) ? <span className="hint" style={{ margin: 0 }}>—</span> : r.late ? <Pill tone="red">Quá hạn</Pill> : dayjs(v).format('DD/MM/YYYY')) },
        ]} />
      <FeedbackDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function FeedbackDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  const qc = useQueryClient();
  const can = useCan();
  const q = useQuery({ queryKey: ['feedback', id], enabled: id != null, queryFn: () => api<any>(`/admin/feedbacks/${id}`) });
  const depts = useQuery({ queryKey: ['opts', 'departments'], queryFn: () => api<any>('/admin/departments?all=1').catch(() => ({ items: [] })), enabled: id != null });
  const [lead, setLead] = useState<string | undefined>();
  const [co, setCo] = useState<string | undefined>();
  const [pr, setPr] = useState<string | undefined>();
  const [note, setNote] = useState<string | undefined>();
  const [reply, setReply] = useState<string | undefined>();
  const d = q.data;
  const save = useMutation({
    mutationFn: (body: any) => api(`/admin/feedbacks/${id}`, { method: 'PATCH', body }),
    onSuccess: () => { message.success('Đã cập nhật'); qc.invalidateQueries({ queryKey: ['feedbacks'] }); qc.invalidateQueries({ queryKey: ['feedback-counts'] }); qc.invalidateQueries({ queryKey: ['feedback', id] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setReply(undefined); },
    onError: showError,
  });
  const remind = useMutation({ mutationFn: () => api(`/admin/feedbacks/${id}/remind`, { method: 'POST' }), onSuccess: () => { message.success(`Đã ghi nhận nhắc việc ${d?.leadUnit || ''}`); qc.invalidateQueries({ queryKey: ['feedback', id] }); }, onError: showError });
  const L = lead ?? d?.leadUnit ?? '', C = co ?? d?.coUnit ?? '', P = pr ?? d?.priority, N = note ?? d?.internalNote ?? '', R = reply ?? d?.replyContent ?? '';
  const dirty = !!d && (L !== d.leadUnit || C !== d.coUnit || P !== d.priority || N !== d.internalNote);
  const body = (extra: any = {}) => ({ ...(L !== d.leadUnit ? { leadUnit: L } : {}), ...(C !== d.coUnit ? { coUnit: C } : {}), ...(P !== d.priority ? { priority: P } : {}), ...(N !== d.internalNote ? { internalNote: N } : {}), ...extra });
  const opts = (depts.data?.items ?? []).map((x: any) => ({ value: x.name }));
  const open = !!d && !['REPLIED', 'CLOSED'].includes(d.status);
  const approve = can('feedback', 'approve'), edit = can('feedback', 'edit');
  const step = d ? ({ NEW: 0, RECEIVED: 1, PROCESSING: 2, WAITING_REPLY: 3, REPLIED: 4, CLOSED: 4 } as any)[d.status] : 0;
  const steps = ['Người dân gửi phản ánh', 'Tiếp nhận, phân loại', 'Phân công chủ trì, phối hợp', 'Xử lý tại hiện trường', 'Phản hồi người dân, đóng'];
  const mutate = (b: any) => { if (b.status === 'PROCESSING' && !L.trim()) { message.warning('Hãy chọn đơn vị/cán bộ chủ trì trước khi chuyển sang xử lý'); return; } if (b.status === 'REPLIED' && !R.trim()) { message.warning('Nhập nội dung phản hồi cho người dân'); return; } save.mutate(body(b)); };
  return (
    <Drawer open={id != null} onClose={() => { setLead(undefined); setCo(undefined); setPr(undefined); setNote(undefined); setReply(undefined); onClose(); }} width={600} destroyOnClose
      title={d ? <div><div className="hint" style={{ margin: 0 }}>{d.code} · {fmt(d.createdAt)}</div><div style={{ fontSize: 16 }}>{d.title}</div></div> : 'Phản ánh'}
      footer={d ? (
        <Space wrap style={{ justifyContent: 'flex-end', width: '100%' }}>
          {dirty && edit ? <Button loading={save.isPending} onClick={() => save.mutate(body())}>Lưu thay đổi</Button> : null}
          {d.status === 'NEW' && edit ? <><Button onClick={() => mutate({ status: 'RECEIVED' })}>Chỉ tiếp nhận</Button><Button type="primary" disabled={!approve} onClick={() => mutate({ status: 'PROCESSING' })}>Tiếp nhận & phân công</Button></> : null}
          {d.status === 'RECEIVED' && edit ? <Button type="primary" disabled={!approve} onClick={() => mutate({ status: 'PROCESSING' })}>Phân công & xử lý</Button> : null}
          {(d.status === 'PROCESSING' || d.status === 'WAITING_REPLY') && edit ? <>
            {approve ? <Button loading={remind.isPending} onClick={() => remind.mutate()}>Nhắc việc</Button> : null}
            {d.status === 'PROCESSING' ? <Button onClick={() => mutate({ status: 'WAITING_REPLY' })}>Chuyển chờ phản hồi</Button> : null}
            <Button type="primary" onClick={() => mutate({ status: 'REPLIED', replyContent: R })}>Hoàn thành & phản hồi</Button></> : null}
          {d.status === 'REPLIED' && edit ? <><Button onClick={() => mutate({ status: 'PROCESSING' })}>Mở lại xử lý</Button><Button onClick={() => Modal.confirm({ title: 'Đóng hồ sơ phản ánh?', okText: 'Đóng hồ sơ', cancelText: 'Hủy', onOk: () => mutate({ status: 'CLOSED' }) })}>Đóng hồ sơ</Button></> : null}
          {d.status === 'CLOSED' && edit ? <Button onClick={() => mutate({ status: 'PROCESSING' })}>Mở lại</Button> : null}
          {d.status === 'NEW' && edit ? <Button danger onClick={() => Modal.confirm({ title: 'Đóng phản ánh này (không xử lý)?', okText: 'Đóng', cancelText: 'Hủy', onOk: () => mutate({ status: 'CLOSED' }) })}>Đóng</Button> : null}
        </Space>) : null}>
      {q.isLoading || !d ? <Skeleton active /> : (
        <div>
          <Space wrap style={{ marginBottom: 12 }}>
            <Pill tone={(({ NEW: 'amber', RECEIVED: 'blue', PROCESSING: 'purple', WAITING_REPLY: 'teal', REPLIED: 'green', CLOSED: '' } as any)[d.status])}>{FEEDBACK_STATUS_LABEL[d.status as FeedbackStatus]}</Pill>
            <Pill tone={prTone(d.priority) as any}>{PRIORITY_LABEL[d.priority as keyof typeof PRIORITY_LABEL]}</Pill>
            {d.late ? <Pill tone="red">Quá hạn</Pill> : null}
            {d.rating ? <Pill tone="amber">{'★'.repeat(d.rating)} người dân đánh giá</Pill> : null}
          </Space>
          <dl className="kv">
            <dt>Lĩnh vực</dt><dd>{d.category ? <span className="pill" style={{ background: `${d.category.color}1a`, color: d.category.color }}>{d.category.name}</span> : '—'} <span className="hint">· hạn xử lý {d.slaDays} ngày</span></dd>
            <dt>Tổ dân phố</dt><dd>{d.hamlet || '—'}</dd>
            <dt>Người gửi</dt><dd>{d.submitter.anonymous ? 'Ẩn danh' : <>{d.submitter.fullName || '(không để lại tên)'}{d.submitter.birthDate ? ` · sinh ${dayjs(d.submitter.birthDate).format('DD/MM/YYYY')}` : ''}{d.submitter.address ? ` · ${d.submitter.address}` : ''}{d.submitter.phone ? ` · ${d.submitter.phone}` : ''}{d.submitter.phoneMasked ? <span className="hint"> (SĐT được che — chỉ người có quyền Duyệt/Phân công xem đủ)</span> : null}</>}</dd>
            <dt>Hạn xử lý</dt><dd>{['REPLIED', 'CLOSED'].includes(d.status) ? 'Đã xong' : dayjs(d.dueAt).format('DD/MM/YYYY HH:mm')}</dd>
            <dt>Địa điểm</dt><dd>{d.location || '—'}</dd>
          </dl>
          <p style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{d.content}</p>
          {d.attachments.length ? <Image.PreviewGroup><Space wrap>{d.attachments.map((u: string) => <Image key={u} src={assetUrl(u)} width={86} height={66} style={{ objectFit: 'cover', borderRadius: 8 }} />)}</Space></Image.PreviewGroup> : null}
          {d.police ? <div className="note" style={{ marginTop: 12 }}>Phản ánh lĩnh vực ANTT: chuyển Công an xã xử lý, UBND chỉ theo dõi kết quả.</div> : null}
          <h3 style={{ marginTop: 18, fontSize: 13.5 }}>Tiến trình</h3>
          <div className="timeline">{steps.map((s, i) => <div key={s} className={i > step ? 'pend' : ''}><b>{s}</b><small>{i <= step ? (i === 0 ? fmt(d.createdAt) : 'Đã thực hiện') : 'Chưa thực hiện'}</small></div>)}</div>
          <h3 style={{ marginTop: 18, fontSize: 13.5 }}>Nhật ký xử lý</h3>
          <div className="timeline">{d.events.map((e: any) => <div key={e.id}><b>{EV_LABEL[e.type] ?? e.type}</b> — {e.note}<small>{e.byName} · {fmt(e.createdAt)}</small></div>)}</div>
          {edit ? (
            <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
              <div><label className="hint">Chủ trì (đơn vị/cán bộ)</label><AutoComplete style={{ width: '100%' }} disabled={!approve} value={L} options={opts} onChange={setLead} placeholder="Chọn hoặc nhập tên đơn vị/cán bộ" /></div>
              <div><label className="hint">Phối hợp</label><AutoComplete style={{ width: '100%' }} disabled={!approve} value={C} options={opts} onChange={setCo} placeholder="Không bắt buộc" /></div>
              <div><label className="hint">Mức độ</label><Select style={{ width: '100%' }} disabled={!approve} value={P} onChange={setPr} options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} /></div>
              <div><label className="hint">Ghi chú nội bộ (người dân không thấy)</label><Input.TextArea rows={2} value={N} onChange={(e) => setNote(e.target.value)} /></div>
              {open || d.status === 'REPLIED' ? <div><label className="hint">Nội dung phản hồi gửi người dân (bắt buộc khi hoàn thành)</label><Input.TextArea rows={4} value={R} onChange={(e) => setReply(e.target.value)} placeholder="Nội dung sẽ hiển thị cho người dân trong Mini App" /></div> : null}
            </div>
          ) : null}
        </div>
      )}
    </Drawer>
  );
}
