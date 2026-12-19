import Select from '../common/Select';

export default function AlertFilters({ filters, onChange, servers = [] }) {
  const set = (k) => (v) => onChange({ ...filters, [k]: v });
  return (
    <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
      <Select label="Severity" value={filters.severity} onChange={set('severity')} placeholder="All severities" options={[{ value: 'warning', label: 'Warning' }, { value: 'critical', label: 'Critical' }]} />
      <Select label="Status" value={filters.status} onChange={set('status')} placeholder="All statuses" options={[{ value: 'active', label: 'Active' }, { value: 'resolved', label: 'Resolved' }]} />
      <Select label="Server" value={filters.serverId} onChange={set('serverId')} placeholder="All servers" options={servers.map((s) => ({ value: s._id, label: s.name }))} />
    </div>
  );
}
