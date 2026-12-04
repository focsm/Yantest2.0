import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BrandMark } from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../hooks/useAuth.jsx';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/participants', label: 'Participants', icon: 'users' },
  { to: '/admin/batches', label: 'Batches', icon: 'batch' },
  { to: '/admin/domains', label: 'Domains', icon: 'layers' },
  { to: '/admin/topics', label: 'Topics', icon: 'tag' },
  { to: '/admin/questions', label: 'Question Bank', icon: 'help' },
  { to: '/admin/assessments', label: 'Assessments', icon: 'clipboard' },
  { to: '/admin/reports', label: 'Reports', icon: 'chart' },
  { to: '/admin/audit', label: 'Audit Logs', icon: 'shield' },
  { to: '/admin/settings', label: 'Settings', icon: 'settings' }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-brand-600 to-sky-500 text-white shadow-lg shadow-brand-600/25' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
          <Icon name={n.icon} className="h-[18px] w-[18px]" />{n.label}
        </NavLink>
      ))}
    </nav>
  );
  const footer = (
    <div className="m-3 rounded-xl border border-white/10 p-3">
      <div className="truncate text-sm font-semibold text-white">{user?.Full_Name}</div>
      <div className="truncate text-xs text-slate-400">{user?.Email}</div>
      <button onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"><Icon name="logout" className="h-4 w-4" />Sign out</button>
    </div>
  );
  return (
    <div className="min-h-screen bg-slate-50/70 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-black lg:flex">
        <div className="px-5 py-5"><BrandMark subtitle="ADMIN CONSOLE" /></div>
        {nav}
        {footer}
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-black px-4 py-3 lg:hidden">
        <BrandMark subtitle="ADMIN CONSOLE" />
        <button className="rounded-lg p-2 text-white hover:bg-white/10" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-navy-950/60" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-black py-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between px-5"><BrandMark subtitle="ADMIN CONSOLE" /><button className="p-2 text-white" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="close" /></button></div>
            {nav}
            {footer}
          </aside>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
    </div>
  );
}
