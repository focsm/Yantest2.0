import { Link, Outlet } from 'react-router-dom';
import { BrandMark } from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../hooks/useAuth.jsx';

export default function ParticipantLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50/60">
      <header className="sticky top-0 z-30 border-b border-sky-500/20 bg-black">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/dashboard"><BrandMark subtitle="SKILL ASSESSMENT" /></Link>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold text-white">{user?.Full_Name}</div>
              <div className="text-xs text-slate-400">{user?.Email}</div>
            </div>
            <button onClick={logout} className="btn border border-white/15 px-3 py-2 text-slate-200 hover:bg-white/10" aria-label="Sign out">
              <Icon name="logout" className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6"><Outlet /></main>
    </div>
  );
}
