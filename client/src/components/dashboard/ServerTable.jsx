import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';
import { formatPercent, timeAgo, usageBar, usageColor } from '../../utils/formatters';
import { Server } from 'lucide-react';

export function UsageCell({ value, threshold }) {
  if (value === null || value === undefined) return <span className="text-slate-600">—</span>;
  return (
    <div className="flex items-center gap-2 min-w-[96px]">
      <div className="h-1.5 w-14 rounded-full bg-line overflow-hidden"><div className={`h-full ${usageBar(value, threshold)}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
      <span className={`text-xs tabular-nums ${usageColor(value, threshold)}`}>{formatPercent(value)}</span>
    </div>
  );
}

export default function DashboardServerTable({ servers = [] }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Server health</h3>
        <Link to="/servers" className="text-xs text-accent hover:underline">Manage servers</Link>
      </div>
      {servers.length === 0 ? (
        <EmptyState icon={Server} title="No servers match" description="Add a server to start generating simulated metrics." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-panel/60"><tr><th className="th">Server</th><th className="th">Status</th><th className="th">CPU</th><th className="th">Memory</th><th className="th">Disk</th><th className="th">Updated</th></tr></thead>
            <tbody className="divide-y divide-line">
              {servers.map((s) => (
                <tr key={s._id} className="hover:bg-panel/50">
                  <td className="td"><Link to={`/servers/${s._id}`} className="font-medium text-slate-100 hover:text-accent">{s.name}</Link><div className="text-xs text-slate-500">{s.region} · {s.environment}</div></td>
                  <td className="td"><StatusBadge status={s.status} /></td>
                  <td className="td"><UsageCell value={s.latestMetric?.cpu} threshold={s.thresholds.cpu} /></td>
                  <td className="td"><UsageCell value={s.latestMetric?.memory} threshold={s.thresholds.memory} /></td>
                  <td className="td"><UsageCell value={s.latestMetric?.disk} threshold={s.thresholds.disk} /></td>
                  <td className="td text-xs text-slate-500">{timeAgo(s.latestMetric?.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
