import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Server } from 'lucide-react';
import serverService from '../services/serverService';
import { getErrorMessage } from '../services/api';
import usePolling from '../hooks/usePolling';
import useRefreshInterval from '../hooks/useRefreshInterval';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Select from '../components/common/Select';
import Pagination from '../components/common/Pagination';
import SimulatedBadge from '../components/common/SimulatedBadge';
import ServerForm from '../components/servers/ServerForm';
import ServerTable from '../components/servers/ServerTable';
import ServerCard from '../components/servers/ServerCard';

export default function Servers() {
  const toast = useToast();
  const interval = useRefreshInterval();
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get('search') || '';
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [search, setSearch] = useState(urlSearch);
  const [filters, setFilters] = useState({ region: '', environment: '', status: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ data: [], regions: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formState, setFormState] = useState(null); // {server?}
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL (navbar search) -> local state
  useEffect(() => { setSearchInput(urlSearch); setSearch(urlSearch); setPage(1); }, [urlSearch]);
  // Debounce typing
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { refresh } = usePolling(async () => {
    try {
      const res = await serverService.list({ search: search || undefined, region: filters.region || undefined, environment: filters.environment || undefined, status: filters.status || undefined, page, limit: 10 });
      setData(res);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load servers'));
    } finally {
      setLoading(false);
    }
  }, interval, { deps: [search, filters.region, filters.environment, filters.status, page] });

  const save = async (payload) => {
    setSaving(true);
    try {
      if (formState.server) { await serverService.update(formState.server._id, payload); toast.success('Server updated'); }
      else { await serverService.create(payload); toast.success('Server created — simulated metrics will start shortly'); }
      setFormState(null);
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save server'));
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await serverService.remove(toDelete._id);
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
      refresh();
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete server')); }
    finally { setDeleting(false); }
  };

  const setFilter = (k) => (v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };
  const clearSearch = () => { setSearchInput(''); if (urlSearch) setParams({}); };
  const hasFilters = search || filters.region || filters.environment || filters.status;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><SimulatedBadge /></div>
        <Button icon={Plus} onClick={() => setFormState({})}>Add server</Button>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="block"><span className="label">Search</span>
          <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-9" placeholder="Name or hostname" aria-label="Search servers" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} /></div>
        </label>
        <Select label="Region" value={filters.region} onChange={setFilter('region')} placeholder="All regions" options={data.regions} />
        <Select label="Environment" value={filters.environment} onChange={setFilter('environment')} placeholder="All environments" options={['Development', 'Staging', 'Production']} />
        <Select label="Status" value={filters.status} onChange={setFilter('status')} placeholder="All statuses" options={[{ value: 'online', label: 'Online' }, { value: 'warning', label: 'Warning' }, { value: 'offline', label: 'Offline' }]} />
      </div>

      {loading ? <LoadingSpinner label="Loading servers…" /> : error && !data.data.length ? <ErrorMessage message={error} onRetry={refresh} /> : data.data.length === 0 ? (
        <div className="card"><EmptyState icon={Server} title={hasFilters ? 'No servers match your filters' : 'No servers yet'}
          description={hasFilters ? 'Try adjusting or clearing the filters.' : 'Add a server to start generating simulated metrics.'}
          action={hasFilters ? <Button variant="secondary" onClick={() => { clearSearch(); setFilters({ region: '', environment: '', status: '' }); }}>Clear filters</Button> : <Button icon={Plus} onClick={() => setFormState({})}>Add server</Button>} /></div>
      ) : (
        <>
          <ServerTable servers={data.data} onEdit={(server) => setFormState({ server })} onDelete={setToDelete} />
          <div className="md:hidden grid gap-3">{data.data.map((s) => <ServerCard key={s._id} server={s} onEdit={(server) => setFormState({ server })} onDelete={setToDelete} />)}</div>
          <Pagination pagination={data.pagination} onPage={setPage} />
        </>
      )}

      <Modal open={!!formState} onClose={() => setFormState(null)} title={formState?.server ? 'Edit server' : 'Add server'} size="lg">
        {formState && <ServerForm initial={formState.server} onSubmit={save} onCancel={() => setFormState(null)} submitting={saving} submitLabel={formState.server ? 'Save changes' : 'Create server'} />}
      </Modal>
      <ConfirmDialog open={!!toDelete} title="Delete server" confirmLabel="Delete" loading={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
        message={`Delete "${toDelete?.name}"? Its simulated metric history and alerts will be permanently removed.`} />
    </div>
  );
}
