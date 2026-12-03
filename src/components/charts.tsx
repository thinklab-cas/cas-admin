import type { ReactNode } from 'react';

export const Kpi = ({ tone = '', label, value, sub, icon }: { tone?: '' | 'r' | 'g' | 'b' | 'a'; label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) => (
  <div className={`kpi ${tone}`}><small>{label}{icon}</small><b>{value}</b><span>{sub}</span></div>
);
export const Pill = ({ tone = '', children }: { tone?: 'red' | 'green' | 'blue' | 'amber' | 'purple' | 'teal' | ''; children: ReactNode }) => <span className={`pill ${tone ? `p-${tone}` : ''}`}>{children}</span>;
export const Box = ({ title, sub, action, children, className = '' }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) => (
  <div className={`box ${className}`}>{title ? <div className="box-h"><div><h3>{title}</h3>{sub ? <div className="sub">{sub}</div> : null}</div>{action}</div> : null}{children}</div>
);

export function HBars({ items, max, color = 'var(--red)' }: { items: { n: string; v: number; c?: string }[]; max?: number; color?: string }) {
  const m = max ?? Math.max(1, ...items.map((i) => i.v));
  return <>{items.map((it) => <div className="hbar" key={it.n}><span>{it.n}</span><div className="t"><i style={{ width: `${(it.v / m) * 100}%`, background: it.c ?? color }} /></div><b style={{ textAlign: 'right' }}>{it.v}</b></div>)}</>;
}

export function LineChart({ series, labels, colors, height = 200, every = 3 }: { series: number[][]; labels: string[]; colors: string[]; height?: number; every?: number }) {
  const W = 640, H = height, p = 30;
  const max = Math.max(4, ...series.flat());
  const x = (i: number) => p + (i * (W - p - 10)) / Math.max(1, labels.length - 1);
  const y = (v: number) => H - 24 - (v / max) * (H - 44);
  return (
    <div className="chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Biểu đồ đường">
      {[0, 1, 2, 3, 4].map((k) => { const v = Math.round((max * k) / 4); return <g key={k}><line x1={p} x2={W - 10} y1={y(v)} y2={y(v)} stroke="#EEE7E2" /><text x={p - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#8a8f98">{v}</text></g>; })}
      {labels.map((l, i) => (i % every === 0 || i === labels.length - 1 ? <text key={i} x={x(i)} y={H - 6} fontSize="10" textAnchor="middle" fill="#8a8f98">{l}</text> : null))}
      {series.map((s, k) => <g key={k}><polyline fill="none" stroke={colors[k]} strokeWidth="2.4" strokeLinejoin="round" points={s.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />{s.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2.6" fill={colors[k]}><title>{`${labels[i]}: ${v}`}</title></circle>)}</g>)}
    </svg></div>
  );
}

export function Donut({ items, unit = 'phản ánh' }: { items: { n: string; v: number; c: string }[]; unit?: string }) {
  const tot = items.reduce((a, b) => a + b.v, 0) || 1;
  let a = -Math.PI / 2;
  const paths = items.map((it) => {
    const b = a + (it.v / tot) * Math.PI * 2; const r = 54, cx = 70, cy = 70; const L = b - a > Math.PI ? 1 : 0;
    const d = `M${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)} A${r} ${r} 0 ${L} 1 ${cx + r * Math.cos(b - 0.0001)} ${cy + r * Math.sin(b - 0.0001)}`; a = b;
    return <path key={it.n} d={d} stroke={it.c} strokeWidth="20" fill="none"><title>{`${it.n}: ${it.v}`}</title></path>;
  });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <svg viewBox="0 0 140 140" width="140" height="140">{paths}<text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1d1f24">{items.reduce((x, y) => x + y.v, 0)}</text><text x="70" y="86" textAnchor="middle" fontSize="10" fill="#8a8f98">{unit}</text></svg>
      <div style={{ display: 'grid', gap: 6, fontSize: 12 }}>{items.map((it) => <div key={it.n}><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: it.c, marginRight: 6 }} />{it.n} <b>{it.v}</b></div>)}</div>
    </div>
  );
}
