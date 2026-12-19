import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatChartTick, formatDateTime } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';
import { LineChart as ChartIcon } from 'lucide-react';

export default function ResourceChart({ title, data = [], series, range = '1h', unit = '%', domain = [0, 100], height = 240, kind = 'area', threshold, subtitle }) {
  const fmt = (v) => (typeof v === 'number' ? `${v.toFixed(1)}${unit}` : v);
  const Chart = kind === 'area' ? AreaChart : LineChart;
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {data.length === 0 ? (
        <EmptyState icon={ChartIcon} title="No data in this range" description="Metrics appear once the simulator has recorded snapshots." />
      ) : (
        <div style={{ height }} role="img" aria-label={`${title} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <Chart data={data} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`g-${title.replace(/\W/g, '')}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={s.color} stopOpacity={0.3} /><stop offset="95%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="#1f2a3d" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="timestamp" tickFormatter={(t) => formatChartTick(t, range)} stroke="#475569" tick={{ fontSize: 11 }} minTickGap={40} />
              <YAxis stroke="#475569" tick={{ fontSize: 11 }} domain={domain} tickFormatter={(v) => `${Math.round(v)}`} width={44} />
              <Tooltip contentStyle={{ background: '#0f1623', border: '1px solid #1f2a3d', borderRadius: 8, fontSize: 12 }} labelFormatter={formatDateTime} formatter={(v, n) => [fmt(v), n]} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
              {threshold && <ReferenceLine y={threshold} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Threshold', fill: '#f59e0b', fontSize: 10, position: 'insideTopRight' }} />}
              {series.map((s) => kind === 'area'
                ? <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} fill={`url(#g-${title.replace(/\W/g, '')}-${s.key})`} dot={false} isAnimationActive={false} />
                : <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={false} isAnimationActive={false} />)}
            </Chart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
