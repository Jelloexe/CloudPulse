import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import metricService from '../services/metricService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import Select from '../components/common/Select';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import { formatDateTime } from '../utils/formatters';

const ACTIONS = [
  ['user_registered', 'User registration'], ['user_login', 'Login'], ['server_created', 'Server created'], ['server_updated', 'Server updated'],
  ['server_deleted', 'Server deleted'], ['alert_created', 'Alert created'], ['alert_resolved', 'Alert resolved'], ['profile_updated', 'Profile updated'], ['password_changed', 'Password changed'],
].map(([value, label]) => ({ value, label }));
const LABEL = Object.fromEntries(ACTIONS.map((a) => [a.value, a.label]));

export default function ActivityLogs() {
  const interval = useRefreshInterval();
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { refresh } = usePolling(async () => {
    try { setResult(await metricService.activity({ action: action || undefined, page, limit: 20 })); setError(''); }
    catch (err) { setError(getErrorMessage(err, 'Failed to load activity')); }
    finally { setLoading(false); }
  }, interval, { deps: [action, page] });

  return (
    <div className="space-y-5">
      <div className="card p-4 max-w-xs"><Select label="Action" value={action} onChange={(v) => { setAction(v); setPage(1); }} placeholder="All actions" options={ACTIONS} /></div>
      {loading ? <LoadingSpinner label="Loading activity…" /> : error && result.data.length === 0 ? <ErrorMessage message={error} onRetry={refresh} /> : (
        <div className="card overflow-hidden">
          {result.data.length === 0 ? <EmptyState icon={ScrollText} title="No activity yet" /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-panel/60"><tr><th className="th">Action</th><th className="th">Description</th><th className="th">User</th><th className="th">Timestamp</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {result.data.map((l) => (
                    <tr key={l._id} className="hover:bg-panel/50">
                      <td className="td"><span className="rounded border border-line bg-panel px-2 py-0.5 text-xs text-slate-300">{LABEL[l.action] || l.action}</span></td>
                      <td className="td whitespace-normal text-slate-300 min-w-[260px]">{l.description}</td>
                      <td className="td text-slate-400">{l.user?.name || 'Unknown'}</td>
                      <td className="td text-slate-500 text-xs">{formatDateTime(l.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={result.pagination} onPage={setPage} />
        </div>
      )}
    </div>
  );
}
