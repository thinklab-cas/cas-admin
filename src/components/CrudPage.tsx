import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, message, type FormInstance } from 'antd';
import type { Rule } from 'antd/es/form';
import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';
import { ApiError, api, assetUrl, showError } from '../api';
import { useCan } from '../hooks';
import { ImageUpload } from './ImageUpload';
import { RichText } from './RichText';

export interface Field {
  name: string; label: string;
  type?: 'text' | 'textarea' | 'number' | 'switch' | 'select' | 'image' | 'rich' | 'date' | 'datetime' | 'weekdays' | 'custom';
  required?: boolean; help?: string; placeholder?: string; options?: { label: string; value: string | number }[];
  optionsFrom?: { resource: string; labelKey?: string };
  tableRender?: (v: any, row: any) => ReactNode; inTable?: boolean; width?: number;
  rules?: (form: FormInstance) => Rule[];
  custom?: (form: FormInstance) => ReactNode; hidden?: (v: any) => boolean; multiple?: boolean; tableOnly?: boolean;
}
export interface CrudProps {
  resource: string; title: string; fields: Field[]; searchable?: boolean; defaults?: Record<string, any>;
  canCreate?: boolean; canDelete?: boolean; fetchOnEdit?: boolean; modalWidth?: number; filterKey?: string; filterValue?: string | number;
  extraColumns?: any[]; toolbar?: ReactNode; hint?: string;
  beforeSubmit?: (v: any) => any; afterLoad?: (row: any) => any;
}

const toForm = (fields: Field[], row: any) => {
  const v = { ...row };
  for (const f of fields) {
    if (f.type === 'date' && v[f.name]) v[f.name] = dayjs(v[f.name]);
    if (f.type === 'datetime' && v[f.name]) v[f.name] = dayjs(v[f.name]);
  }
  return v;
};
const fromForm = (fields: Field[], v: any) => {
  const o = { ...v };
  for (const f of fields) {
    if (f.type === 'date') o[f.name] = v[f.name] ? dayjs(v[f.name]).format('YYYY-MM-DD') : null;
    if (f.type === 'datetime') o[f.name] = v[f.name] ? dayjs(v[f.name]).toISOString() : null;
    if (f.type === 'number' && (o[f.name] === null || o[f.name] === undefined)) delete o[f.name];
  }
  return o;
};

function SelectField({ f, value, onChange }: { f: Field; value?: any; onChange?: (v: any) => void }) {
  const q = useQuery({ queryKey: ['opts', f.optionsFrom?.resource], enabled: !!f.optionsFrom, queryFn: () => api<{ items: any[] }>(`/admin/${f.optionsFrom!.resource}?all=1`) });
  const opts = f.options ?? q.data?.items.map((i) => ({ value: i.id, label: i[f.optionsFrom?.labelKey ?? 'name'] })) ?? [];
  return <Select value={value} onChange={onChange} mode={f.multiple ? 'multiple' : undefined} options={opts} loading={q.isLoading} placeholder={f.placeholder ?? 'Chọn…'} allowClear={!f.required} showSearch optionFilterProp="label" />;
}

/** Tài nguyên → module phân quyền (khớp RESOURCES ở backend). */
const RES_MODULE: Record<string, string> = {
  hamlets: 'hamlets', banners: 'banners', 'menu-items': 'settings', utilities: 'utilities', directory: 'about', timeline: 'timeline', 'reception-sites': 'reception', 'reception-schedules': 'reception',
  'faq-categories': 'faq', faqs: 'faq', services: 'procedures', departments: 'settings', 'culture-sites': 'culture', hotlines: 'hotlines', 'legal-docs': 'legal', 'pledge-templates': 'pledges',
  'feedback-categories': 'settings', 'news-categories': 'news', news: 'news', officers: 'officers', users: 'accounts',
};

export function CrudPage(p: CrudProps) {
  const qc = useQueryClient();
  const can = useCan();
  const mod = RES_MODULE[p.resource];
  const [form] = Form.useForm();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any | 'new' | null>(null);
  const canCreate = (p.canCreate ?? true) && (!mod || can(mod, 'create'));
  const canDelete = (p.canDelete ?? true) && (!mod || can(mod, 'edit'));
  const canEdit = !mod || can(mod, 'edit');
  const key = ['crud', p.resource, page, q, p.filterKey, p.filterValue];
  const list = useQuery({
    queryKey: key,
    queryFn: () => api<{ items: any[]; total: number }>(`/admin/${p.resource}?page=${page}&pageSize=20${q ? `&q=${encodeURIComponent(q)}` : ''}${p.filterKey && p.filterValue !== undefined ? `&${p.filterKey}=${p.filterValue}` : ''}`),
  });
  const invalidate = () => { qc.invalidateQueries({ queryKey: ['crud', p.resource] }); qc.invalidateQueries({ queryKey: ['opts'] }); };
  const save = useMutation({
    mutationFn: (v: any) => {
      const body = fromForm(p.fields, p.beforeSubmit ? p.beforeSubmit(v) : v);
      return editing === 'new' ? api(`/admin/${p.resource}`, { method: 'POST', body }) : api(`/admin/${p.resource}/${(editing as any).id}`, { method: 'PUT', body });
    },
    onSuccess: () => { message.success('Đã lưu'); setEditing(null); invalidate(); },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) form.setFields(Object.entries(e.fields).map(([name, msg]) => ({ name: name.split('.'), errors: [msg] })));
      showError(e);
    },
  });
  const del = useMutation({ mutationFn: (id: number) => api(`/admin/${p.resource}/${id}`, { method: 'DELETE' }), onSuccess: () => { message.success('Đã xóa'); invalidate(); }, onError: showError });

  const open = async (row: any | 'new') => {
    form.resetFields();
    if (row === 'new') { form.setFieldsValue({ enabled: true, sortOrder: 0, ...p.defaults }); setEditing('new'); return; }
    const full = p.fetchOnEdit ? await api(`/admin/${p.resource}/${row.id}`) : row;
    form.setFieldsValue(toForm(p.fields, p.afterLoad ? p.afterLoad(full) : full));
    setEditing(row);
  };

  const columns = [
    ...p.fields.filter((f) => f.inTable !== false && f.type !== 'rich' && (f.type !== 'custom' || f.tableOnly) && f.type !== 'textarea').map((f) => ({
      title: f.label, dataIndex: f.name, width: f.width, ellipsis: true,
      render: (v: any, row: any) => f.tableRender ? f.tableRender(v, row) : f.type === 'switch' ? (v ? <Tag color="green">Bật</Tag> : <Tag>Tắt</Tag>) : f.type === 'image' ? (v ? <img src={assetUrl(v)} alt="" style={{ height: 36, borderRadius: 4 }} /> : '—') : f.type === 'select' ? (f.options?.find((o) => o.value === v)?.label ?? v) : v ?? '—',
    })),
    ...(p.extraColumns ?? []),
    { title: 'Thao tác', key: 'a', width: 150, fixed: 'right' as const, render: (_: any, row: any) => (
      <Space>
        {canEdit ? <Button size="small" icon={<EditOutlined />} onClick={() => open(row)}>Sửa</Button> : null}
        {canDelete ? <Popconfirm title="Xóa mục này?" description="Thao tác không thể hoàn tác." okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }} onConfirm={() => del.mutate(row.id)}><Button size="small" danger icon={<DeleteOutlined />}>Xóa</Button></Popconfirm> : null}
      </Space>) },
  ];

  return (
    <div>
      <div className="page-head">
        <h2>{p.title}</h2>
        <Space wrap>
          {p.searchable !== false ? <Input.Search allowClear placeholder="Tìm kiếm…" onSearch={(v) => { setQ(v); setPage(1); }} style={{ width: 240 }} /> : null}
          {p.toolbar}
          {canCreate ? <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>Thêm mới</Button> : null}
        </Space>
      </div>
      {p.hint ? <p className="hint">{p.hint}</p> : null}
      <Table rowKey="id" size="middle" loading={list.isLoading} dataSource={list.data?.items} columns={columns} scroll={{ x: 'max-content' }}
        locale={{ emptyText: 'Chưa có dữ liệu. Bấm “Thêm mới” để bắt đầu.' }}
        pagination={{ current: page, pageSize: 20, total: list.data?.total ?? 0, onChange: setPage, showTotal: (t) => `${t} mục`, showSizeChanger: false }} />
      <Modal open={!!editing} title={editing === 'new' ? `Thêm mới — ${p.title}` : `Sửa — ${p.title}`} width={p.modalWidth ?? 720} destroyOnHidden maskClosable={false}
        okText="Lưu" cancelText="Hủy" confirmLoading={save.isPending} onCancel={() => setEditing(null)} onOk={() => form.validateFields().then((v) => save.mutate({ ...form.getFieldsValue(true), ...v })).catch(() => message.warning('Vui lòng kiểm tra các ô báo lỗi màu đỏ'))}>
        <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 12 }}>
          {p.fields.filter((f) => !f.tableOnly).map((f) => (
            <Form.Item key={f.name} noStyle shouldUpdate={(a, b) => a[f.name] !== b[f.name] || !!f.hidden}>
              {({ getFieldsValue }) => f.hidden?.(getFieldsValue(true)) ? null : (
                <Form.Item name={f.name} label={f.label} extra={f.help} required={f.required || !!f.rules} valuePropName={f.type === 'switch' ? 'checked' : 'value'}
                  rules={[...(f.required ? [{ required: true, message: `Vui lòng nhập ${f.label.toLowerCase()}` }] : []), ...(f.rules?.(form) ?? [])]}>
                  {f.type === 'textarea' ? <Input.TextArea rows={4} showCount maxLength={5000} placeholder={f.placeholder} />
                    : f.type === 'number' ? <InputNumber min={0} style={{ width: 160 }} />
                    : f.type === 'switch' ? <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                    : f.type === 'select' ? <SelectField f={f} />
                    : f.type === 'image' ? <ImageUpload />
                    : f.type === 'rich' ? <RichText />
                    : f.type === 'date' ? <DatePicker format="DD/MM/YYYY" style={{ width: 200 }} />
                    : f.type === 'datetime' ? <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: 220 }} />
                    : f.type === 'weekdays' ? <Input placeholder="Ví dụ: Thứ 2 - Thứ 6" />
                    : f.type === 'custom' ? f.custom!(form)
                    : <Input placeholder={f.placeholder} maxLength={f.name.toLowerCase().includes('url') ? 1000 : 300} />}
                </Form.Item>
              )}
            </Form.Item>
          ))}
        </Form>
      </Modal>
    </div>
  );
}
