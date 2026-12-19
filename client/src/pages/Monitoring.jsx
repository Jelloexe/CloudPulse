import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import serverService from '../services/serverService';
import metricService from '../services/metricService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import ResourceChart from '../components/dashboard/ResourceChart';
import Select from '../components/common/Select';
import SimulatedBadge from '../components/common/SimulatedBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { TIME_RANGES, formatDateTime, formatTime } from '../utils/formatters';

const METRICS = [
  { key: 'cpu', label: 'CPU', unit: '%' }, { key: 'memory', label: 'Memory', unit: '%' }, { key: 'disk', label: 'Disk', unit: '%' },
  { key: 'networkIn', label: 'Network In', unit: ' Mbps' }, { key: 'networkOut', label: 'Network Out', unit: ' Mbps' },
];

function summarize(points) {
  const out = {};
  for (const { key } of METRICS) {
    const v = points.map((p) => p[key]).filter((n) => typeof n === 'number');
    out[key] = v.length ? { avg: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v) } : null;
  }
  return out;
}

export default function Monitoring() {
  const interval = useRefreshInterval();
  const [servers, setServers] = useState([]);
  const [serverId, setServerId] = useState('');
  const [range, setRange] = useState('1h');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [points, setPoints] = useState([]);
  const [apiSummary, setApiSummary] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { serverService.list({ limit: 200 }).then((r) => setServers(r.data)).catch(() => {}); }, []);

  const isCustom = range === 'custom';
  const customValid = isCustom && custom.from && custom.to && new Date(custom.from) < new Date(custom.to);

  const { refresh, refreshing } = usePolling(async () => {
    if (isCustom && !customValid) { setLoading(false); return; }
    const q = isCustom ? { from: new Date(custom.from).toISOString(), to: new Date(custom.to).toISOString() } : { range };
    try {
      if (serverId) {
        const r = await metricService.forServer(serverId, { ...q, limit: 1000 });
        setPoints(r.data); setApiSummary(r.summary);
      } else {
        const r = await metricService.dashboardMetrics(q);
        setPoints(r.data); setApiSummary(null);
      }
      setUpdatedAt(new Date()); setError('');
    } catch (err) { setError(getErrorMessage(err, 'Failed to load metrics')); }
    finally { setLoading(false); }
  }, interval, { deps: [serverId, range, custom.from, custom.to] });

  const summary = useMemo(() => apiSummary || summarize(points), [apiSummary, points]);
  const chartRange = isCustom ? '24h' : range;
  const server = servers.find((s) => s._id === serverId);

  return (
    <div className="space-y-6">
      <div className="card p-4 flex flex-wrap items-end gap-3">
        <Select label="Server" value={serverId} onChange={setServerId} placeholder="All servers (aggregate)" options={servers.map((s) => ({ value: s._id, label: s.name }))} className="w-56" />
        <Select label="Time range" value={range} onChange={setRange} options={[...TIME_RANGES, { value: 'custom', label: 'Custom range…' }]} className="w-44" />
        {isCustom && (
          <>
            <label className="block"><span className="label">From</span><input type="datetime-local" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /></label>
            <label className="block"><span className="label">To</span><input type="datetime-local" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></label>
          </>
        )}
        <div className="ml-auto flex flex-col items-end gap-1.5">
          <SimulatedBadge />
          <span className="text-xs text-slate-500 flex items-center gap-1.5"><RefreshCw size={12} className={refreshing ? 'animate-spin text-accent-cyan' : ''} />
            {updatedAt ? `Updated ${formatTime(updatedAt)}` : 'Not loaded'}{interval > 0 && ` · every ${interval / 1000}s`}</span>
        </div>
      </div>
      {isCustom && !customValid && <p className="text-sm text-amber-400">Select a valid custom start and end time (start must be before end).</p>}
      <p className="text-xs text-slate-500 -mt-3">Metrics shown are produced by CloudPulse’s simulation engine and stored in MongoDB. They do not reflect any real cloud infrastructure.</p>

      {loading ? <LoadingSpinner label="Loading metrics…" /> : error && points.length === 0 ? <ErrorMessage message={error} onRetry={refresh} /> : (
        <>
          {error && <ErrorMessage message={`Refresh failed: ${error}`} onRetry={refresh} />}
          <div className="card overflow-x-auto">
            <table className="w-full">
              <caption className="sr-only">Metric statistics</caption>
              <thead className="bg-panel/60"><tr><th className="th">Metric</th><th className="th">Average</th><th className="th">Minimum</th><th className="th">Maximum</th></tr></thead>
              <tbody className="divide-y divide-line">
                {METRICS.map(({ key, label, unit }) => (
                  <tr key={key}>
                    <td className="td font-medium text-slate-200">{label}</td>
                    {['avg', 'min', 'max'].map((k) => <td key={k} className="td tabular-nums text-slate-300">{summary[key] ? `${Number(summary[key][k]).toFixed(1)}${unit}` : '—'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <ResourceChart title="CPU usage" data={points} range={chartRange} series={[{ key: 'cpu', name: 'CPU', color: '#3b82f6' }]} threshold={server?.thresholds.cpu} />
            <ResourceChart title="Memory (RAM) usage" data={points} range={chartRange} series={[{ key: 'memory', name: 'Memory', color: '#22d3ee' }]} threshold={server?.thresholds.memory} />
            <ResourceChart title="Disk usage" data={points} range={chartRange} series={[{ key: 'disk', name: 'Disk', color: '#a78bfa' }]} threshold={server?.thresholds.disk} />
            <ResourceChart title="Network traffic" data={points} range={chartRange} unit=" Mbps" domain={[0, 'auto']} kind="line" series={[{ key: 'networkIn', name: 'Inbound', color: '#22c55e' }, { key: 'networkOut', name: 'Outbound', color: '#f59e0b' }]} />
          </div>
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-line"><h3 className="text-sm font-semibold text-white">Time series (latest 15 points)</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-panel/60"><tr>{['Time', 'CPU %', 'Memory %', 'Disk %', 'Net in (Mbps)', 'Net out (Mbps)'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {points.slice(-15).reverse().map((p) => (
                    <tr key={p._id || p.timestamp}>
                      <td className="td text-slate-400">{formatDateTime(p.timestamp)}</td>
                      {METRICS.map(({ key }) => <td key={key} className="td tabular-nums">{Number(p[key]).toFixed(1)}</td>)}
                    </tr>
                  ))}
                  {points.length === 0 && <tr><td className="td text-slate-500" colSpan={6}>No data points in this range.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
