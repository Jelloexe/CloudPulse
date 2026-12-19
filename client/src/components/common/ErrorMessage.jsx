import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({ message = 'Something went wrong', onRetry }) {
  return (
    <div role="alert" className="card border-crit/30 bg-crit/5 p-4 flex items-start gap-3">
      <AlertTriangle size={18} className="text-crit mt-0.5 shrink-0" />
      <div className="flex-1">
        <p className="text-sm text-red-300">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"><RefreshCw size={13} /> Retry</button>
      )}
    </div>
  );
}
