import { PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PRIORITIES, PRIORITY_LABEL } from '@cas/shared';
import { Button, Checkbox, DatePicker, Drawer, Form, Input, Radio, Select, Space, Table, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, showError } from '../api';
import { Kpi, Pill } from '../components/charts';
import { useCan } from '../hooks';

const stTone = (s: string) => (s === 'Hoàn thành' ? 'green' : s === 'Quá hạn' ? 'red' : 'blue');
export function Tasks() {
  const can = useCan();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const [status, setStatus] = useState<string>();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(sp.get('new') === '1');
  const [detail, setDetail] = useState<any>(null);
  const [form] = Form.useForm();
  const list = useQuery({ queryKey: ['tasks', status, q], queryFn: () => api<any>(`/admin/tasks?${status ? `status=${encodeURIComponent(status)}&` : ''}${q ? `q=${encodeURIComponent(q)}` : ''}`) });
  const hams = useQuery({ queryKey: ['opts', 'hamlets'], queryFn: () => api<any>('/admin/hamlets?all=1').catch(() => ({ items: [] })) });
  const depts = useQuery({ queryKey: ['opts', 'departments'], queryFn: () => api<any>('/admin/departments?all=1').catch(() => ({ items: [] })) });
  useEffect(() => { if (sp.get('new') === '1') { setOpen(true); sp.delete('new'); setSp(sp, { replace: true }); } }, []);
  const create = useMutation({
    mutationFn: (v: any) => api('/admin/tasks', { method: 'POST', body: { ...v, allHamlets: v.target === 'all', hamletIds: v.target === 'hamlets' ? v.hamletIds : [], units: v.target === 'units' ? v.units : [], fromDate: v.range[0].format('YYYY-MM-DD'), toDate: v.range[1].format('YYYY-MM-DD') } }),
    onSuccess: () => { message.success('Đã giao nhiệm vụ'); setOpen(false); form.resetFields(); qc.invalidateQueries({ queryKey: ['tasks'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); }, onError: showError,
  });
  const toggle = useMutation({ mutationFn: (p: { id: number; tid: number; done: boolean }) => api(`/admin/tasks/${p.id}/targets/${p.tid}`, { method: 'PATCH', body: { done: p.done } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['tasks'] }); }, onError: showError });
  const s = list.data?.summary ?? { total: 0, doing: 0, done: 0, late: 0 };
  const cur = detail && list.data?.items.find((t: any) => t.id === detail.id);
  return (
    <div>
      <div className="g4">
        <Kpi label="Tổng nhiệm vụ" value={s.total} sub="Đang quản lý" /><Kpi tone="b" label="Đang thực hiện" value={s.doing} /><Kpi tone="g" label="Hoàn thành" value={s.done} /><Kpi tone="r" label="Quá hạn" value={s.late} />
      </div>
      <Space wrap style={{ margin: '14px 0' }}>
        <Input.Search allowClear placeholder="Tên nhiệm vụ" style={{ width: 240 }} onSearch={setQ} />
        <Select allowClear placeholder="Tất cả trạng thái" style={{ width: 180 }} value={status} onChange={setStatus} options={['Đang thực hiện', 'Hoàn thành', 'Quá hạn'].map((x) => ({ value: x, label: x }))} />
        {can('tasks', 'create') ? <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>Thêm nhiệm vụ</Button> : null}
      </Space>
      <Table<any> rowKey="id" loading={list.isLoading} dataSource={list.data?.items} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Chưa có nhiệm vụ. Bấm “Thêm nhiệm vụ”.' }} onRow={(r) => ({ onClick: () => setDetail(r), className: 'clickable' })}
        columns={[{ title: 'Nhiệm vụ', dataIndex: 'title', render: (v) => <b>{v}</b> }, { title: 'Danh mục', dataIndex: 'category', render: (v) => v || '—' },
          { title: 'Thời gian', render: (_, r) => <span className="hint" style={{ margin: 0 }}>{dayjs(r.fromDate).format('DD/MM/YYYY')} – {dayjs(r.toDate).format('DD/MM/YYYY')}</span> }, { title: 'Đối tượng', dataIndex: 'unit' },
          { title: 'Tiến độ', render: (_, r) => <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="progress" style={{ width: 90 }}><i style={{ width: `${r.total ? (r.done / r.total) * 100 : 0}%` }} /></div><span className="hint" style={{ margin: 0 }}>{r.done}/{r.total}</span></div> },
          { title: 'Mức độ', dataIndex: 'priority', render: (v) => <Pill tone={v === 'URGENT' ? 'red' : v === 'PRIORITY' ? 'amber' : ''}>{PRIORITY_LABEL[v as keyof typeof PRIORITY_LABEL]}</Pill> }, { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Pill tone={stTone(v) as any}>{v}</Pill> }]} />
      <Drawer title="Thêm nhiệm vụ" open={open} onClose={() => setOpen(false)} width={520} destroyOnClose
        footer={<Space style={{ float: 'right' }}><Button onClick={() => setOpen(false)}>Hủy</Button><Button type="primary" loading={create.isPending} onClick={() => form.validateFields().then((v) => create.mutate(v))}>Giao nhiệm vụ</Button></Space>}>
        <Form form={form} layout="vertical" initialValues={{ priority: 'NORMAL', target: 'all' }}>
          <Form.Item name="title" label="Tên nhiệm vụ" rules={[{ required: true, message: 'Nhập tên nhiệm vụ' }]}><Input /></Form.Item>
          <Form.Item name="category" label="Danh mục"><Select allowClear options={['Chuyển đổi số', 'Địa bàn', 'Trật tự đô thị', 'Môi trường', 'Kinh tế'].map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="target" label="Giao cho"><Radio.Group options={[{ value: 'all', label: 'Tất cả tổ dân phố' }, { value: 'hamlets', label: 'Chọn tổ dân phố' }, { value: 'units', label: 'Cán bộ / đơn vị' }]} /></Form.Item>
          <Form.Item noStyle shouldUpdate>{() => form.getFieldValue('target') === 'hamlets' ? <Form.Item name="hamletIds" label="Tổ dân phố" rules={[{ required: true, message: 'Chọn ít nhất một tổ' }]}><Select mode="multiple" showSearch optionFilterProp="label" options={hams.data?.items.map((h: any) => ({ value: h.id, label: h.name }))} /></Form.Item> : form.getFieldValue('target') === 'units' ? <Form.Item name="units" label="Cán bộ / đơn vị" rules={[{ required: true, message: 'Chọn ít nhất một đơn vị' }]}><Select mode="tags" options={depts.data?.items.map((d: any) => ({ value: d.name, label: d.name }))} /></Form.Item> : null}</Form.Item>
          <Form.Item name="range" label="Thời gian thực hiện" rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}><DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="priority" label="Mức độ"><Select options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Drawer>
      <Drawer title={cur?.title} open={!!cur} onClose={() => setDetail(null)} width={520} destroyOnClose>
        {cur ? <div>
          <Space wrap><Pill tone={stTone(cur.status) as any}>{cur.status}</Pill><Tag>{cur.done}/{cur.total} hoàn thành</Tag></Space>
          <p className="hint">{dayjs(cur.fromDate).format('DD/MM/YYYY')} – {dayjs(cur.toDate).format('DD/MM/YYYY')} · {cur.description}</p>
          <Table<any> size="small" pagination={false} rowKey="id" dataSource={cur.targets} columns={[{ title: 'Tổ / đơn vị', dataIndex: 'name', render: (v) => v || '—' }, { title: 'Hoàn thành', align: 'center', render: (_, t) => <Checkbox checked={t.done} disabled={!can('tasks', 'edit')} onChange={(e) => toggle.mutate({ id: cur.id, tid: t.id, done: e.target.checked })} /> }]} />
        </div> : null}
      </Drawer>
    </div>
  );
}
