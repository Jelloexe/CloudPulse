import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading…', fullScreen = false }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 text-slate-400 ${fullScreen ? 'min-h-screen' : 'py-16'}`}>
      <Loader2 className="animate-spin text-accent-cyan" size={28} />
      <span className="text-sm">{label}</span>
    </div>
  );
}
