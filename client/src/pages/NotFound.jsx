import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <p className="text-6xl font-bold text-accent-cyan">404</p>
      <h1 className="mt-3 text-xl font-semibold text-white">Page not found</h1>
      <p className="mt-1 text-sm text-slate-400">The page you’re looking for doesn’t exist.</p>
      <Link to="/dashboard" className="mt-5 text-sm text-accent hover:underline">Back to dashboard</Link>
    </div>
  );
}
