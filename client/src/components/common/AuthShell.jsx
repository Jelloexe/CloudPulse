import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-accent to-accent-cyan flex items-center justify-center"><Activity size={22} className="text-white" /></div>
          <span className="text-2xl font-semibold text-white">Cloud<span className="text-accent-cyan">Pulse</span></span>
        </div>
        <div className="card p-6 sm:p-8 shadow-xl shadow-black/40">
          <h1 className="text-xl font-semibold text-white">{title}</h1>
          <p className="text-sm text-slate-400 mt-1 mb-6">{subtitle}</p>
          {children}
        </div>
        <p className="text-center text-sm text-slate-500 mt-5">{footer}</p>
        <p className="text-center text-xs text-slate-600 mt-6">Real-time visibility into your cloud infrastructure.<br />Metrics are simulated — no real servers are monitored.</p>
      </div>
    </div>
  );
}
export { Link };
