import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell } from 'lucide-react';
import alertService from '../services/alertService';
import serverService from '../services/serverService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import { useToast } from '../context/ToastContext';
import AlertCard from '../components/alerts/AlertCard';
import AlertFilters from '../components/alerts/AlertFilters';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SimulatedBadge from '../components/common/SimulatedBadge';
import { getErrorMessage as errMsg } from '../services/api';

export default function Alerts() {
  const toast = useToast();
  const interval = useRefreshInterval();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ severity: '', status: params.get('status') || '', serverId: '' });
  const [page, setPage] = useState(1);
  const [servers, setServers] = useState([]);
  const [result, setResult] = useState({ data: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolvingId, setResolvingId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { serverService.list({ limit: 200 }).then((r) => setServers(r.data)).catch(() => {}); }, []);

  const { refresh } = usePolling(async () => {
    try {
      const r = await alertService.list({ severity: filters.severity || undefined, status: filters.status || undefined, serverId: filters.serverId || undefined, page, limit: 10 });
      setResult(r); setError('');
    } catch (err) { setError(getErrorMessage(err, 'Failed to load alerts')); }
    finally { setLoading(false); }
  }, interval, { deps: [filters.severity, filters.status, filters.serverId, page] });

  const resolve = async () => {
    const alert = confirm;
    setResolvingId(alert._id);
    try { await alertService.resolve(alert._id); toast.success('Alert resolved'); setConfirm(null); refresh(); }
    catch (err) { toast.error(errMsg(err)); setConfirm(null); refresh(); }
    finally { setResolvingId(null); }
  };

  return (
    <div className="space-y-5">
      <SimulatedBadge />
      <AlertFilters filters={filters} onChange={(f) => { setFilters(f); setPage(1); }} servers={servers} />
      {loading ? <LoadingSpinner label="Loading alerts…" /> : error && result.data.length === 0 ? <ErrorMessage message={error} onRetry={refresh} /> : result.data.length === 0 ? (
        <div className="card"><EmptyState icon={Bell} title="No alerts found" description="Alerts are generated automatically when simulated metrics exceed a server’s thresholds." /></div>
      ) : (
        <>
          <div className="space-y-3">{result.data.map((a) => <AlertCard key={a._id} alert={a} resolving={resolvingId === a._id} onResolve={setConfirm} />)}</div>
          <div className="card"><Pagination pagination={result.pagination} onPage={setPage} />{result.pagination?.pages <= 1 && <p className="px-4 py-3 text-xs text-slate-500">{result.pagination?.total} alert(s)</p>}</div>
        </>
      )}
      <ConfirmDialog open={!!confirm} title="Resolve alert" confirmLabel="Resolve" loading={!!resolvingId} onCancel={() => setConfirm(null)} onConfirm={resolve}
        message={confirm ? `Mark the ${confirm.severity} ${confirm.metricType} alert on ${confirm.server?.name || 'this server'} as resolved? A new alert may be raised if the threshold is breached again.` : ''} />
    </div>
  );
}
