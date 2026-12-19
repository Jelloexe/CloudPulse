import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('cp_sidebar_collapsed') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const toggle = () => setCollapsed((c) => { localStorage.setItem('cp_sidebar_collapsed', c ? '0' : '1'); return !c; });

  return (
    <div className={`min-h-screen bg-bg ${user?.preferences?.compactTables ? 'compact' : ''}`}>
      <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className={`transition-all duration-200 ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-[250px]'}`}>
        <Navbar onMenu={() => setMobileOpen(true)} />
        <main className="p-4 lg:p-6 max-w-[1600px] mx-auto"><Outlet /></main>
      </div>
    </div>
  );
}
