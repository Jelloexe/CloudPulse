import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import serverService from '../services/serverService';
import metricService from '../services/metricService';
import alertService from '../services/alertService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import Select from '../components/common/Select';
import SimulatedBadge from '../components/common/SimulatedBadge';
import ServerForm from '../components/servers/ServerForm';
import ResourceChart from '../components/dashboard/ResourceChart';
import { UsageCell } from '../components/dashboard/ServerTable';
import AlertCard from '../components/alerts/AlertCard';
import EmptyState from '../components/common/EmptyState';
import { TIME_RANGES, formatDateTime, formatMbps } from '../utils/formatters';

export default function ServerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const interval = useRefreshInterval();
  const [server, setServer] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [range, setRange] = useState('1h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);

  const { refresh } = usePolling(async () => {
    try {
      const [s, m, a] = await Promise.all([
        serverService.get(id), metricService.forServer(id, { range, limit: 500 }), alertService.list({ serverId: id, limit: 10 }),
      ]);
      setServer(s.data); setMetrics(m.data); setAlerts(a.data); setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load server'));
    } finally { setLoading(false); }
  }, interval, { deps: [id, range] });

  useEffect(() => { setLoading(true); }, [id]);

  const save = async (payload) => {
    setSaving(true);
    try { await serverService.update(id, payload); toast.success('Server updated'); setEditing(false); refresh(); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setSaving(false); }
  };
  const remove = async () => {
    setDeleting(true);
    try { await serverService.remove(id); toast.success('Server deleted'); navigate('/servers', { replace: true }); }
    catch (err) { toast.error(getErrorMessage(err)); setDeleting(false); }
  };
  const resolve = useCallback(async (alert) => {
    setResolvingId(alert._id);
    try { await alertService.resolve(alert._id); toast.success('Alert resolved'); refresh(); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setResolvingId(null); }
  }, [toast, refresh]);

  if (loading) return <LoadingSpinner label="Loading server…" />;
  if (!server) return (
    <div className="space-y-4"><ErrorMessage message={error || 'Server not found'} onRetry={refresh} /><Link to="/servers" className="text-sm text-accent hover:underline">← Back to servers</Link></div>
  );

  const m = server.latestMetric;
  const tiles = [
    { label: 'CPU', node: <UsageCell value={m?.cpu} threshold={server.thresholds.cpu} />, th: `${server.thresholds.cpu}%` },
    { label: 'Memory', node: <UsageCell value={m?.memory} threshold={server.thresholds.memory} />, th: `${server.thresholds.memory}%` },
    { label: 'Disk', node: <UsageCell value={m?.disk} threshold={server.thresholds.disk} />, th: `${server.thresholds.disk}%` },
    { label: 'Network', node: <span className="text-sm tabular-nums text-slate-100">{m ? `↓ ${formatMbps(m.networkIn)}  ↑ ${formatMbps(m.networkOut)}` : '—'}</span>, th: `${server.thresholds.network} Mbps` },
  ];

  return (
    <div className="space-y-6">
      <Link to="/servers" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><ArrowLeft size={15} /> Servers</Link>
      {error && <ErrorMessage message={`Refresh failed: ${error}`} onRetry={refresh} />}

      <div className="card p-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap"><h2 className="text-xl font-semibold text-white">{server.name}</h2><StatusBadge status={server.status} /><SimulatedBadge /></div>
          <p className="text-sm text-slate-400 font-mono mt-1">{server.hostname}</p>
          {server.description && <p className="text-sm text-slate-400 mt-2 max-w-2xl">{server.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <p className="text-xs uppercase tracking-wider text-slate-500">{t.label}</p>
            <div className="mt-2">{t.node}</div>
            <p className="mt-2 text-[11px] text-slate-600">Warning threshold: {t.th}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-end"><Select value={range} onChange={setRange} options={TIME_RANGES} className="w-44" /></div>
      <div className="grid md:grid-cols-2 gap-4">
        <ResourceChart title="CPU utilization" data={metrics} range={range} series={[{ key: 'cpu', name: 'CPU', color: '#3b82f6' }]} threshold={server.thresholds.cpu} />
        <ResourceChart title="Memory utilization" data={metrics} range={range} series={[{ key: 'memory', name: 'Memory', color: '#22d3ee' }]} threshold={server.thresholds.memory} />
        <ResourceChart title="Disk utilization" data={metrics} range={range} series={[{ key: 'disk', name: 'Disk', color: '#a78bfa' }]} threshold={server.thresholds.disk} />
        <ResourceChart title="Network traffic" data={metrics} range={range} unit=" Mbps" domain={[0, 'auto']} kind="line" series={[{ key: 'networkIn', name: 'Inbound', color: '#22c55e' }, { key: 'networkOut', name: 'Outbound', color: '#f59e0b' }]} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Metadata</h3>
          <dl className="space-y-2 text-sm">
            {[['Region', server.region], ['Environment', server.environment], ['Created', formatDateTime(server.createdAt)], ['Updated', formatDateTime(server.updatedAt)], ['Last metric', formatDateTime(m?.timestamp)], ['Server ID', server._id]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-slate-200 text-right truncate">{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-white">Associated alerts</h3>
          {alerts.length === 0 ? <div className="card"><EmptyState title="No alerts for this server" /></div> :
            alerts.map((a) => <AlertCard key={a._id} alert={a} onResolve={resolve} resolving={resolvingId === a._id} />)}
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit server" size="lg">
        <ServerForm initial={server} onSubmit={save} onCancel={() => setEditing(false)} submitting={saving} submitLabel="Save changes" />
      </Modal>
      <ConfirmDialog open={confirmDelete} title="Delete server" confirmLabel="Delete" loading={deleting} onCancel={() => setConfirmDelete(false)} onConfirm={remove}
        message={`Delete "${server.name}"? Its metric history and alerts will be permanently removed.`} />
    </div>
  );
}
