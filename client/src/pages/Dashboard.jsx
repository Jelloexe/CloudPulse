import { useState } from 'react';
import { Server, CheckCircle2, WifiOff, BellRing, RefreshCw, HeartPulse } from 'lucide-react';
import metricService from '../services/metricService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/dashboard/MetricCard';
import ResourceChart from '../components/dashboard/ResourceChart';
import DashboardServerTable from '../components/dashboard/ServerTable';
import RecentAlerts from '../components/dashboard/RecentAlerts';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import SimulatedBadge from '../components/common/SimulatedBadge';
import Select from '../components/common/Select';
import { Link } from 'react-router-dom';
import { TIME_RANGES, formatDateTime, formatTime, timeAgo } from '../utils/formatters';

const HEALTH_TONE = { Healthy: 'text-ok', Degraded: 'text-warn', Critical: 'text-crit', 'No servers': 'text-slate-400' };
const HEALTH_BAR = { Healthy: 'bg-ok', Degraded: 'bg-warn', Critical: 'bg-crit', 'No servers': 'bg-slate-600' };

export default function Dashboard() {
  const { user } = useAuth();
  const interval = useRefreshInterval();
  const [range, setRange] = useState(user?.preferences?.defaultTimeRange || '1h');
  const [serverId, setServerId] = useState('');
  const [stats, setStats] = useState(null);
  const [series, setSeries] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const { refresh, refreshing } = usePolling(async () => {
    try {
      const [s, m] = await Promise.all([metricService.dashboardStats(), metricService.dashboardMetrics({ range, ...(serverId && { serverId }) })]);
      setStats(s.data);
      setSeries(m.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, interval, { deps: [range, serverId] });

  if (loading) return <LoadingSpinner label="Loading dashboard…" />;
  if (error && !stats) return <ErrorMessage message={error} onRetry={refresh} />;

  const servers = stats.servers;
  const shown = serverId ? servers.filter((s) => s._id === serverId) : servers;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <SimulatedBadge />
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <RefreshCw size={12} className={refreshing ? 'animate-spin text-accent-cyan' : ''} />
            Last updated: <span data-testid="last-updated" title={formatDateTime(stats.lastUpdated)}>{formatTime(stats.lastUpdated)}</span>
            {interval > 0 && <span>· refreshes every {interval / 1000}s</span>}
          </span>
        </div>
        <div className="flex gap-3">
          <Select value={range} onChange={setRange} options={TIME_RANGES} className="w-40" />
          <Select value={serverId} onChange={setServerId} placeholder="All servers" options={servers.map((s) => ({ value: s._id, label: s.name }))} className="w-44" />
        </div>
      </div>

      {error && <ErrorMessage message={`Refresh failed: ${error}`} onRetry={refresh} />}

      {servers.length === 0 ? (
        <div className="card"><EmptyState icon={Server} title="No servers yet" description="Register your first server and CloudPulse will start generating simulated metrics for it."
          action={<Link to="/servers" className="text-sm text-accent hover:underline">Add a server →</Link>} /></div>
      ) : null}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard label="Total Servers" value={stats.totalServers} icon={Server} tone="blue" hint={`${stats.warningServers} with warnings`} />
        <MetricCard label="Online Servers" value={stats.onlineServers} icon={CheckCircle2} tone="green" hint="Healthy and reporting" />
        <MetricCard label="Offline Servers" value={stats.offlineServers} icon={WifiOff} tone="red" hint="Simulated outages" />
        <MetricCard label="Active Alerts" value={stats.activeAlerts} icon={BellRing} tone="amber" hint={`${stats.criticalAlerts} critical`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><HeartPulse size={16} className="text-accent-cyan" /> Infrastructure health</div>
          <p className={`mt-4 text-4xl font-semibold tabular-nums ${HEALTH_TONE[stats.healthLabel]}`}>{stats.healthScore === null ? '—' : `${stats.healthScore}%`}</p>
          <p className={`text-sm ${HEALTH_TONE[stats.healthLabel]}`}>{stats.healthLabel}</p>
          <div className="mt-4 h-2 rounded-full bg-line overflow-hidden"><div className={`h-full ${HEALTH_BAR[stats.healthLabel]}`} style={{ width: `${stats.healthScore ?? 0}%` }} /></div>
          <p className="mt-3 text-xs text-slate-500">Weighted score: online 100%, warning 60%, offline 0%.</p>
        </div>
        <div className="lg:col-span-2"><ResourceChart title="CPU utilization" data={series} range={range} series={[{ key: 'cpu', name: 'CPU', color: '#3b82f6' }]} height={200} subtitle="Average across selected servers" /></div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <ResourceChart title="Memory utilization" data={series} range={range} series={[{ key: 'memory', name: 'Memory', color: '#22d3ee' }]} />
        <ResourceChart title="Disk utilization" data={series} range={range} series={[{ key: 'disk', name: 'Disk', color: '#a78bfa' }]} />
      </div>
      <ResourceChart title="Network traffic" data={series} range={range} unit=" Mbps" domain={[0, 'auto']} kind="line" subtitle="Total inbound / outbound across selected servers"
        series={[{ key: 'networkIn', name: 'Inbound', color: '#22c55e' }, { key: 'networkOut', name: 'Outbound', color: '#f59e0b' }]} />

      <DashboardServerTable servers={shown} />

      <div className="grid lg:grid-cols-2 gap-4">
        <RecentAlerts alerts={stats.recentAlerts} />
        <div className="card">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent activity</h3>
            <Link to="/activity" className="text-xs text-accent hover:underline">View all</Link>
          </div>
          {stats.recentActivity.length === 0 ? <EmptyState title="No activity yet" /> : (
            <ul className="divide-y divide-line">
              {stats.recentActivity.map((a) => (
                <li key={a._id} className="px-5 py-3 flex justify-between gap-3">
                  <p className="text-sm text-slate-300 min-w-0 truncate">{a.description}</p>
                  <span className="text-xs text-slate-500 shrink-0">{timeAgo(a.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
