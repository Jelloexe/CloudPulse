const TONES = {
  blue: 'text-blue-400 bg-accent/10 border-accent/20',
  green: 'text-green-400 bg-ok/10 border-ok/20',
  red: 'text-red-400 bg-crit/10 border-crit/20',
  amber: 'text-amber-400 bg-warn/10 border-warn/20',
  cyan: 'text-cyan-300 bg-accent-cyan/10 border-accent-cyan/20',
};

export default function MetricCard({ label, value, icon: Icon, tone = 'blue', hint, to }) {
  return (
    <div className="card p-5" data-testid={`metric-${label.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        {Icon && <span className={`h-9 w-9 rounded-lg border flex items-center justify-center ${TONES[tone]}`}><Icon size={17} /></span>}
      </div>
      <p className="mt-3 text-3xl font-semibold text-white tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
