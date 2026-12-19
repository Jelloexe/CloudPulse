import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Server, Activity, Bell, ScrollText, Settings, ChevronsLeft, ChevronsRight, X } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/servers', label: 'Servers', icon: Server },
  { to: '/monitoring', label: 'Monitoring', icon: Activity },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/activity', label: 'Activity Logs', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Logo({ collapsed }) {
  return (
    <div className="flex items-center gap-2.5 overflow-hidden">
      <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-accent to-accent-cyan flex items-center justify-center">
        <Activity size={18} className="text-white" />
      </div>
      {!collapsed && <span className="text-lg font-semibold tracking-tight text-white">Cloud<span className="text-accent-cyan">Pulse</span></span>}
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }) {
  const content = (isMobile) => {
    const narrow = collapsed && !isMobile;
    return (
      <div className="h-full flex flex-col bg-panel border-r border-line">
        <div className={`h-16 flex items-center border-b border-line px-4 ${narrow ? 'justify-center' : 'justify-between'}`}>
          <Logo collapsed={narrow} />
          {isMobile && <button onClick={onCloseMobile} aria-label="Close menu" className="text-slate-400"><X size={20} /></button>}
        </div>
        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onCloseMobile} title={narrow ? label : undefined}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${narrow ? 'justify-center' : ''} ${isActive ? 'bg-accent/15 text-white border border-accent/30' : 'text-slate-400 hover:bg-line/60 hover:text-slate-100 border border-transparent'}`}>
              <Icon size={18} className="shrink-0" />
              {!narrow && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        {!isMobile && (
          <button onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center gap-2 h-11 border-t border-line text-slate-500 hover:text-slate-200 text-xs">
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Collapse</>}
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <aside className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${collapsed ? 'w-[72px]' : 'w-[250px]'}`}>{content(false)}</aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/70" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-[260px]">{content(true)}</aside>
        </div>
      )}
    </>
  );
}
