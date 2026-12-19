export const formatPercent = (v) => (v === null || v === undefined || Number.isNaN(v) ? '—' : `${Number(v).toFixed(1)}%`);
export const formatMbps = (v) => (v === null || v === undefined || Number.isNaN(v) ? '—' : `${Number(v).toFixed(1)} Mbps`);

export const formatDateTime = (d) => (d ? new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
export const formatTime = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

export function formatChartTick(d, range = '1h') {
  const date = new Date(d);
  if (range === '7d') return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  if (range === '24h') return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(d, now = Date.now()) {
  if (!d) return 'never';
  const s = Math.max(0, Math.floor((now - new Date(d).getTime()) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
export const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export const usageColor = (v, threshold = 80) => (v >= threshold + (100 - threshold) / 2 ? 'text-crit' : v >= threshold ? 'text-warn' : 'text-ok');
export const usageBar = (v, threshold = 80) => (v >= threshold + (100 - threshold) / 2 ? 'bg-crit' : v >= threshold ? 'bg-warn' : 'bg-ok');

export const TIME_RANGES = [
  { value: '15m', label: 'Last 15 min' },
  { value: '1h', label: 'Last hour' },
  { value: '6h', label: 'Last 6 hours' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
];
