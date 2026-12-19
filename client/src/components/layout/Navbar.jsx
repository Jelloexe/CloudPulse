import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import alertService from '../../services/alertService';
import usePolling from '../../hooks/usePolling';
import { initials } from '../../utils/formatters';

const TITLES = {
  '/dashboard': 'Dashboard', '/servers': 'Servers', '/monitoring': 'Monitoring', '/alerts': 'Alerts',
  '/activity': 'Activity Logs', '/settings': 'Settings',
};

export function getBreadcrumbs(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const crumbs = [{ label: 'CloudPulse', to: '/dashboard' }];
  if (parts[0]) crumbs.push({ label: TITLES[`/${parts[0]}`] || 'Page', to: `/${parts[0]}` });
  if (parts[0] === 'servers' && parts[1]) crumbs.push({ label: 'Details', to: pathname });
  return crumbs;
}

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeAlerts, setActiveAlerts] = useState(0);
  const menuRef = useRef(null);

  const crumbs = getBreadcrumbs(location.pathname);
  const title = crumbs[crumbs.length - 1].label === 'Details' ? 'Server Details' : crumbs[crumbs.length - 1].label;

  usePolling(async () => {
    try {
      const d = await alertService.list({ status: 'active', limit: 1 });
      setActiveAlerts(d.pagination.total);
    } catch { /* indicator is best-effort */ }
  }, 30000);

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(`/servers${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-bg/90 backdrop-blur border-b border-line flex items-center gap-3 px-4 lg:px-6">
      <button onClick={onMenu} aria-label="Open menu" className="lg:hidden text-slate-300"><Menu size={22} /></button>
      <div className="min-w-0">
        <h1 className="text-base font-semibold text-white leading-tight truncate">{title}</h1>
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center text-xs text-slate-500">
          {crumbs.map((c, i) => (
            <span key={c.to + i} className="flex items-center">
              {i > 0 && <ChevronRight size={12} className="mx-1" />}
              {i < crumbs.length - 1 ? <Link to={c.to} className="hover:text-slate-300">{c.label}</Link> : <span className="text-slate-400">{c.label}</span>}
            </span>
          ))}
        </nav>
      </div>
      <form onSubmit={submitSearch} className="hidden md:block ml-auto w-64 lg:w-80 relative" role="search">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search servers…" aria-label="Search servers" className="input pl-9 py-1.5" />
      </form>
      <div className="ml-auto md:ml-0 flex items-center gap-2">
        <Link to="/alerts?status=active" aria-label={`${activeAlerts} active alerts`} className="relative h-9 w-9 rounded-lg border border-line bg-panel hover:bg-line flex items-center justify-center text-slate-300">
          <Bell size={17} />
          {activeAlerts > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-crit text-white text-[10px] font-semibold flex items-center justify-center">{activeAlerts > 99 ? '99+' : activeAlerts}</span>}
        </Link>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Profile menu"
            className="h-9 w-9 rounded-full bg-gradient-to-br from-accent to-accent-cyan text-white text-xs font-semibold flex items-center justify-center">
            {initials(user?.name)}
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 mt-2 w-60 card shadow-xl shadow-black/50 py-1">
              <div className="px-4 py-3 border-b border-line">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <Link role="menuitem" to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-line"><User size={15} /> Profile</Link>
              <Link role="menuitem" to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-line"><Settings size={15} /> Settings</Link>
              <button role="menuitem" onClick={logout} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-line"><LogOut size={15} /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
