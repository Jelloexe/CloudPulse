import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { UsageCell } from '../dashboard/ServerTable';
import { timeAgo } from '../../utils/formatters';

export default function ServerTable({ servers, onEdit, onDelete }) {
  return (
    <div className="card overflow-hidden hidden md:block">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-panel/60">
            <tr>{['Server name', 'Hostname', 'Region', 'Environment', 'CPU', 'Memory', 'Disk', 'Status', 'Last updated', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {servers.map((s) => (
              <tr key={s._id} className="hover:bg-panel/50">
                <td className="td"><Link to={`/servers/${s._id}`} className="font-medium text-slate-100 hover:text-accent">{s.name}</Link></td>
                <td className="td text-slate-400 font-mono text-xs max-w-[200px] truncate" title={s.hostname}>{s.hostname}</td>
                <td className="td text-slate-300">{s.region}</td>
                <td className="td"><span className="text-xs rounded border border-line px-2 py-0.5 text-slate-300">{s.environment}</span></td>
                <td className="td"><UsageCell value={s.latestMetric?.cpu} threshold={s.thresholds.cpu} /></td>
                <td className="td"><UsageCell value={s.latestMetric?.memory} threshold={s.thresholds.memory} /></td>
                <td className="td"><UsageCell value={s.latestMetric?.disk} threshold={s.thresholds.disk} /></td>
                <td className="td"><StatusBadge status={s.status} /></td>
                <td className="td text-xs text-slate-500">{timeAgo(s.latestMetric?.timestamp)}</td>
                <td className="td">
                  <div className="flex gap-1">
                    <Link to={`/servers/${s._id}`} aria-label={`View ${s.name}`} className="p-1.5 rounded text-slate-400 hover:bg-line hover:text-white"><Eye size={15} /></Link>
                    <button onClick={() => onEdit(s)} aria-label={`Edit ${s.name}`} className="p-1.5 rounded text-slate-400 hover:bg-line hover:text-white"><Pencil size={15} /></button>
                    <button onClick={() => onDelete(s)} aria-label={`Delete ${s.name}`} className="p-1.5 rounded text-slate-400 hover:bg-line hover:text-red-400"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
