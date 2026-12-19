import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';
import { timeAgo } from '../../utils/formatters';

export default function RecentAlerts({ alerts = [] }) {
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-line flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Recent alerts</h3>
        <Link to="/alerts" className="text-xs text-accent hover:underline">View all</Link>
      </div>
      {alerts.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No alerts" description="Threshold violations will appear here." />
      ) : (
        <ul className="divide-y divide-line">
          {alerts.map((a) => (
            <li key={a._id} className="px-5 py-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-200 truncate">{a.server?.name || 'Deleted server'}</p>
                <p className="text-xs text-slate-500 truncate">{a.message}</p>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <StatusBadge status={a.severity} />
                <p className="text-[11px] text-slate-500">{a.status === 'resolved' ? 'resolved' : timeAgo(a.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
