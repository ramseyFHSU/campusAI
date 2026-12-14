import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, LayoutDashboard, LogOut, Menu, Plus, ShieldCheck, UserRound, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../brand/Brand';
import Avatar from '../common/Avatar';

const NAV = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/tools', 'AI Tools'],
  ['/stories', 'Stories'],
  ['/contact', 'Contact'],
];

const desktopLink = ({ isActive }) =>
  `relative py-6 text-[15px] font-bold ${
    isActive
      ? 'text-ink after:absolute after:bottom-3 after:left-0 after:h-[3px] after:w-full after:rounded after:bg-gold'
      : 'text-slate-700 hover:text-ink'
  }`;

const mobileLink = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded-xl px-4 font-bold ${isActive ? 'bg-amber-100 text-ink' : 'text-slate-800 hover:bg-slate-100'}`;

const menuItem = 'flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left font-semibold text-slate-800 hover:bg-slate-100';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  // Close menus after navigating.
  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  // Close menus with Escape or by clicking elsewhere.
  useEffect(() => {
    if (!mobileOpen && !accountOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };
    const onClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [mobileOpen, accountOpen]);

  const isAdmin = user?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="page-wrap flex h-[72px] items-center justify-between gap-4">
        <Link to="/" aria-label="Campus AI home" className="rounded-lg">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={desktopLink}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link to="/contribute" className="btn-primary hidden md:inline-flex">
                <Plus size={18} aria-hidden="true" /> Contribute
              </Link>

              <div className="relative hidden lg:block" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-2.5 hover:border-ink"
                  aria-expanded={accountOpen}
                  aria-controls="account-menu"
                >
                  <Avatar user={user} className="h-8 w-8 text-sm" />
                  <span className="max-w-[140px] truncate text-sm font-bold">{user.name || 'Account'}</span>
                  <ChevronDown size={16} aria-hidden="true" className={accountOpen ? 'rotate-180 transition' : 'transition'} />
                </button>

                {accountOpen && (
                  <div id="account-menu" className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-200 px-3 pb-3 pt-2">
                      <p className="truncate font-bold">{user.name}</p>
                      <p className="truncate text-sm text-slate-600">{user.email}</p>
                      {isAdmin && <span className="badge-pending mt-2">Admin</span>}
                    </div>
                    <ul className="pt-2">
                      <li>
                        <Link to="/my-contributions" className={menuItem}>
                          <LayoutDashboard size={18} aria-hidden="true" /> My dashboard
                        </Link>
                      </li>
                      <li>
                        <Link to="/profile" className={menuItem}>
                          <UserRound size={18} aria-hidden="true" /> Profile
                        </Link>
                      </li>
                      {isAdmin && (
                        <li>
                          <Link to="/admin" className={menuItem}>
                            <ShieldCheck size={18} aria-hidden="true" /> Admin
                          </Link>
                        </li>
                      )}
                      <li>
                        <button type="button" onClick={logout} className={`${menuItem} text-red-700`}>
                          <LogOut size={18} aria-hidden="true" /> Sign out
                        </button>
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/signin" className="btn-outline hidden sm:inline-flex">
                <UserRound size={18} aria-hidden="true" /> Sign In
              </Link>
              <Link to="/signup" className="btn-primary hidden sm:inline-flex">
                Sign Up <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </>
          )}

          <button
            type="button"
            className="icon-btn lg:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-slate-200 bg-white lg:hidden">
          <div className="page-wrap py-4">
            <nav aria-label="Main" className="grid gap-1">
              {NAV.map(([to, label]) => (
                <NavLink key={to} to={to} end={to === '/'} className={mobileLink}>
                  {label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 border-t border-slate-200 pt-4">
              {user ? (
                <>
                  <div className="mb-3 flex items-center gap-3 px-4">
                    <Avatar user={user} />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{user.name}</p>
                      <p className="truncate text-sm text-slate-600">{isAdmin ? 'Admin' : 'Member'}</p>
                    </div>
                  </div>
                  <nav aria-label="Account" className="grid gap-1">
                    <NavLink to="/contribute" className={mobileLink}>
                      <Plus size={18} aria-hidden="true" /> Contribute
                    </NavLink>
                    <NavLink to="/my-contributions" className={mobileLink}>
                      <LayoutDashboard size={18} aria-hidden="true" /> My dashboard
                    </NavLink>
                    <NavLink to="/profile" className={mobileLink}>
                      <UserRound size={18} aria-hidden="true" /> Profile
                    </NavLink>
                    {isAdmin && (
                      <NavLink to="/admin" className={mobileLink}>
                        <ShieldCheck size={18} aria-hidden="true" /> Admin
                      </NavLink>
                    )}
                    <button type="button" onClick={logout} className={`${mobileLink({ isActive: false })} text-red-700`}>
                      <LogOut size={18} aria-hidden="true" /> Sign out
                    </button>
                  </nav>
                </>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Link to="/signin" className="btn-outline">
                    Sign In
                  </Link>
                  <Link to="/signup" className="btn-primary">
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
