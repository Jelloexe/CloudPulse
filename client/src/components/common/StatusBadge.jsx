const STYLES = {
  online: 'bg-ok/10 text-green-400 border-ok/30',
  warning: 'bg-warn/10 text-amber-400 border-warn/30',
  offline: 'bg-crit/10 text-red-400 border-crit/30',
  critical: 'bg-crit/10 text-red-400 border-crit/30',
  active: 'bg-warn/10 text-amber-400 border-warn/30',
  resolved: 'bg-ok/10 text-green-400 border-ok/30',
  info: 'bg-accent/10 text-blue-400 border-accent/30',
};
const DOT = { online: 'bg-ok', warning: 'bg-warn', offline: 'bg-crit', critical: 'bg-crit', active: 'bg-warn', resolved: 'bg-ok', info: 'bg-accent' };

export default function StatusBadge({ status, label }) {
  const key = status in STYLES ? status : 'info';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STYLES[key]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[key]}`} />
      {label ?? status}
    </span>
  );
}
