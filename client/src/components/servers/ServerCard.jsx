import { Link } from 'react-router-dom';
import { Globe, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { UsageCell } from '../dashboard/ServerTable';
import { timeAgo } from '../../utils/formatters';

export default function ServerCard({ server, onEdit, onDelete }) {
  const m = server.latestMetric;
  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/servers/${server._id}`} className="font-medium text-white hover:text-accent block truncate">{server.name}</Link>
          <p className="text-xs text-slate-500 truncate">{server.hostname}</p>
        </div>
        <StatusBadge status={server.status} />
      </div>
      <p className="text-xs text-slate-400 flex items-center gap-1.5"><Globe size={12} /> {server.region} · {server.environment}</p>
      <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-500">
        <div>CPU<UsageCell value={m?.cpu} threshold={server.thresholds.cpu} /></div>
        <div>Memory<UsageCell value={m?.memory} threshold={server.thresholds.memory} /></div>
        <div>Disk<UsageCell value={m?.disk} threshold={server.thresholds.disk} /></div>
      </div>
      <div className="flex items-center justify-between pt-1 border-t border-line">
        <span className="text-xs text-slate-500">{timeAgo(m?.timestamp)}</span>
        <div className="flex gap-1">
          <button onClick={() => onEdit(server)} aria-label={`Edit ${server.name}`} className="p-1.5 rounded text-slate-400 hover:bg-line hover:text-white"><Pencil size={15} /></button>
          <button onClick={() => onDelete(server)} aria-label={`Delete ${server.name}`} className="p-1.5 rounded text-slate-400 hover:bg-line hover:text-red-400"><Trash2 size={15} /></button>
        </div>
      </div>
    </div>
  );
}
