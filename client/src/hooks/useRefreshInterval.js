import { useAuth } from '../context/AuthContext';

/** Polling interval (ms) from the user's saved preference; 0 disables auto-refresh. */
export default function useRefreshInterval() {
  const { user } = useAuth();
  const s = user?.preferences?.refreshInterval;
  return (Number.isFinite(s) ? s : 10) * 1000;
}
