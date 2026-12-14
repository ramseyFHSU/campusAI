import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, BookOpen, Box, Home, LogOut, Menu, MessageSquare, Settings, Users, X } from 'lucide-react';
import { BrandLogo } from '../../components/brand/Brand';
import Avatar from '../../components/common/Avatar';
import { useAuth } from '../../context/AuthContext';

const LINKS = [
  { to: '/admin', label: 'Dashboard', Icon: Home, end: true },
  { to: '/admin/tools', label: 'Tool submissions', Icon: Box },
  { to: '/admin/stories', label: 'Stories', Icon: BookOpen },
  { to: '/admin/messages', label: 'Messages', Icon: MessageSquare },
  { to: '/admin/users', label: 'Users', Icon: Users },
];

const linkClass = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded-xl px-4 font-bold transition ${isActive ? 'bg-amber-100 text-ink' : 'text-slate-700 hover:bg-slate-100 hover:text-ink'}`;

function AdminNav() {
  return (
    <nav aria-label="Admin" className="grid gap-1">
      {LINKS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={linkClass}>
          <Icon size={20} aria-hidden="true" /> {label}
        </NavLink>
      ))}
      <div className="my-3 border-t border-slate-200" />
      <Link to="/profile" className={linkClass({ isActive: false })}>
        <Settings size={20} aria-hidden="true" /> Profile settings
      </Link>
      <Link to="/" className={linkClass({ isActive: false })}>
        <ArrowLeft size={20} aria-hidden="true" /> Back to site
      </Link>
    </nav>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Sidebar on large screens */}
      <aside className="hidden border-r border-slate-200 bg-white p-4 lg:block">
        <div className="sticky top-4">
          <Link to="/admin" aria-label="Campus AI admin dashboard" className="inline-block rounded-lg px-2">
            <BrandLogo />
          </Link>
          <p className="mb-4 mt-6 px-4 text-xs font-extrabold uppercase tracking-wide text-slate-600">Administration</p>
          <AdminNav />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="icon-btn lg:hidden"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="admin-menu"
                aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}
              >
                {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
              </button>
              <Link to="/admin" className="rounded-lg lg:hidden" aria-label="Campus AI admin dashboard">
                <BrandLogo />
              </Link>
              <p className="hidden text-sm font-bold text-slate-600 lg:block">Admin area</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-3 sm:flex">
                <Avatar user={user} />
                <div className="leading-tight">
                  <p className="max-w-[180px] truncate font-bold">{user?.name}</p>
                  <p className="text-sm text-slate-600">Admin</p>
                </div>
              </div>
              <button type="button" onClick={logout} className="btn-outline btn-sm">
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          </div>

          {menuOpen && (
            <div id="admin-menu" className="border-t border-slate-200 bg-white p-4 lg:hidden">
              <AdminNav />
            </div>
          )}
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-600">
          © {new Date().getFullYear()} FHSU CampusAI. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
