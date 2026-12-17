import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import type { Overview } from '../types';
import { dayLabel, money } from '../utils';

function SectionTitle({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return <div className="section-title"><h2>{title}</h2>{aside}</div>;
}
function ChartTooltip({ active, payload, label, suffix = '', moneyValue = false }: { active?: boolean; payload?: Array<{ value: number; name: string; color?: string }>; label?: string; suffix?: string; moneyValue?: boolean }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><small>{label ? dayLabel(label) : ''}</small><b>{moneyValue ? money(Number(payload[0].value)) : `${Number(payload[0].value).toLocaleString()}${suffix}`}</b></div>;
}
const latencyTick = (value: number) => value >= 1000 ? `${(value / 1000).toFixed(value % 1000 ? 1 : 0)} s` : `${value} ms`;
const costTick = (value: number) => value === 0 ? '$0' : `$${Number(value).toFixed(4)}`;

export default function ChartPanels({ data }: { data: Overview }) {
  return <section className="chart-grid">
    <article className="panel chart-panel latency-panel">
      <SectionTitle title="Latency over time" aside={<span className="legend"><i className="legend-line lime" />Average response</span>} />
      <div className="chart-summary"><strong>{data.avg_latency_ms ? `${data.avg_latency_ms.toLocaleString()} ms` : 'No data'}</strong><span>daily mean</span></div>
      <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={data.daily} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#292d29" vertical={false} strokeDasharray="2 5" />
        <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fill: '#7f877f', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={28} />
        <YAxis width={52} tick={{ fill: '#7f877f', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={latencyTick} />
        <Tooltip content={<ChartTooltip suffix=" ms" />} />
        <Line type="monotone" dataKey="latency" stroke="#c4f178" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0, fill: '#d8ff9c' }} />
      </LineChart></ResponsiveContainer></div>
    </article>
    <article className="panel chart-panel cost-panel">
      <SectionTitle title="Estimated cost" aside={<span className="chart-range">LAST 14 DAYS</span>} />
      <div className="chart-summary"><strong>{money(data.estimated_cost)}</strong><span>total estimate</span></div>
      <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.daily} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
        <defs><linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c4f178" stopOpacity={0.16} /><stop offset="95%" stopColor="#c4f178" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke="#292d29" vertical={false} strokeDasharray="2 5" />
        <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fill: '#7f877f', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={32} />
        <YAxis width={56} tick={{ fill: '#7f877f', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={costTick} />
        <Tooltip content={<ChartTooltip moneyValue />} />
        <Area type="monotone" dataKey="cost" stroke="#c4f178" strokeWidth={1.8} fill="url(#costFill)" />
      </AreaChart></ResponsiveContainer></div>
    </article>
  </section>;
}
