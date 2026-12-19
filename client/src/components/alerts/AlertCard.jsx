import { CheckCircle2, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { formatDateTime, capitalize } from '../../utils/formatters';

export default function AlertCard({ alert, onResolve, resolving }) {
  return (
    <div className={`card p-4 border-l-4 ${alert.severity === 'critical' ? 'border-l-crit' : 'border-l-warn'} ${alert.status === 'resolved' ? 'opacity-70' : ''}`} data-testid="alert-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <StatusBadge status={alert.severity} />
            <StatusBadge status={alert.status} />
            <span className="text-xs uppercase tracking-wider text-slate-500">{alert.metricType}</span>
          </div>
          <p className="text-sm text-slate-100">{alert.message}</p>
          <p className="mt-1 text-xs text-slate-400 flex items-center gap-1.5">
            <Server size={12} />
            {alert.server ? <Link to={`/servers/${alert.server._id}`} className="hover:text-accent">{alert.server.name}</Link> : 'Deleted server'}
            {alert.server && <span className="text-slate-600">· {alert.server.region} · {alert.server.environment}</span>}
          </p>
        </div>
        {alert.status === 'active' && onResolve && (
          <Button size="sm" variant="secondary" icon={CheckCircle2} loading={resolving} onClick={() => onResolve(alert)}>Resolve</Button>
        )}
      </div>
      <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div><dt className="text-slate-500">Value</dt><dd className="text-slate-200 tabular-nums">{alert.value}{alert.metricType === 'network' ? ' Mbps' : alert.metricType === 'availability' ? '' : '%'}</dd></div>
        <div><dt className="text-slate-500">Threshold</dt><dd className="text-slate-200 tabular-nums">{alert.threshold}{alert.metricType === 'network' ? ' Mbps' : alert.metricType === 'availability' ? '' : '%'}</dd></div>
        <div><dt className="text-slate-500">Created</dt><dd className="text-slate-200">{formatDateTime(alert.createdAt)}</dd></div>
        <div><dt className="text-slate-500">{capitalize(alert.status === 'resolved' ? 'resolved' : 'status')}</dt><dd className="text-slate-200">{alert.resolvedAt ? formatDateTime(alert.resolvedAt) : 'Awaiting resolution'}</dd></div>
      </dl>
    </div>
  );
}
