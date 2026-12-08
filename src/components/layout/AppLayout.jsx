import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  UserRound,
  LayoutDashboard,
  Users,
  ClipboardPlus,
  FileCheck2,
  MessageSquareHeart,
  CalendarClock,
  UserCheck,
  FileText,
  CreditCard,
  Briefcase,
  GraduationCap,
  Building2,
  BookOpen,
  UserCog,
  BarChart3,
  Settings,
  Menu,
  X,
  Search,
  Bell,
  LogOut,
  ShieldAlert,
  ExternalLink,
  Wallet,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ChangePasswordModal } from '../modals/ChangePasswordModal';
import { ProfileModal } from '../modals/ProfileModal';
import { useDashboard } from '../../context/DashboardContext';
import { appConfig } from '../../config/appConfig';
import { followUpService } from '../../services/followUpService';
import { AppFooter } from './AppFooter';
import { todayLocal } from '../../utils/helpers';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard', group: 'Overview' },
  { to: '/candidates', label: 'Candidates', icon: Users, module: 'candidates', group: 'Overview' },
  { to: '/results', label: 'Results', icon: BarChart3, module: 'candidates', group: 'Overview' },
  { to: '/enquiries', label: 'Enquiries', icon: ClipboardPlus, module: 'enquiries', group: 'Candidate Lifecycle' },
  { to: '/assessments', label: 'Employability Test', icon: FileCheck2, module: 'assessments', group: 'Candidate Lifecycle' },
  { to: '/counselling', label: 'Counselling', icon: MessageSquareHeart, module: 'counselling', group: 'Candidate Lifecycle' },
  { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, module: 'followUps', group: 'Candidate Lifecycle' },
  { to: '/application-fee', label: 'Application Fee', icon: Wallet, module: 'applicationFee', group: 'Candidate Lifecycle' },
  { to: '/interviews', label: 'L1 & L2', icon: UserCheck, module: 'interviews', group: 'Candidate Lifecycle' },
  { to: '/offers', label: 'Offer Letters', icon: FileText, module: 'offers', group: 'Candidate Lifecycle' },
  { to: '/payments', label: 'Payments', icon: CreditCard, module: 'payments', group: 'Candidate Lifecycle' },
  { to: '/joining', label: 'Joining', icon: Briefcase, module: 'joining', group: 'Candidate Lifecycle' },
  { to: '/training', label: 'Training', icon: GraduationCap, module: 'training', group: 'Candidate Lifecycle' },
  { to: '/banks', label: 'Bank Partners', icon: Building2, module: 'banks', group: 'Masters' },
  { to: '/programs', label: 'Programs', icon: BookOpen, module: 'programs', group: 'Masters' },
  { to: '/form-builder', label: 'Form Builder', icon: SlidersHorizontal, module: 'formBuilder', group: 'Masters' },
  { to: '/employees', label: 'Employees', icon: UserCog, module: 'employees', group: 'Administration' },
  { to: '/reports', label: 'Reports', icon: BarChart3, module: 'reports', group: 'Administration' },
  { to: '/settings', label: 'Settings', icon: Settings, module: 'settings', group: 'Administration' },
];

const NAV_GROUPS = ['Overview', 'Candidate Lifecycle', 'Masters', 'Administration'];
const BANNER_KEY = 'htd_erp_hide_access_banner';

export function AppLayout() {
  const { user, previewMode, can, logout } = useAuth();
  const { dashboards, activeDashboard, setActiveDashboard, isModuleInFlow, isShortFlow, isAdmin, noDashboard } = useDashboard();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [dueCount, setDueCount] = useState(0);
  const [showBanner, setShowBanner] = useState(() => {
    try {
      return sessionStorage.getItem(BANNER_KEY) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!user || !can('followUps', 'V')) return;
    followUpService
      .list()
      .then((rows) => {
        const today = todayLocal();
        const due = (rows || []).filter((f) => f.Status === 'Pending' && f.Date <= today).length;
        setDueCount(due);
      })
      .catch(() => {});
    // Re-count when navigating so the bell stays current after follow-ups are completed
  }, [user, can, location.pathname]);

  const visibleNav = NAV_ITEMS.filter((item) => can(item.module, 'V') && isModuleInFlow(item.module)).map((item) =>
    isShortFlow && item.module === 'joining' ? { ...item, label: 'Enrollment' } : item
  );
  const currentItem = NAV_ITEMS.find(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  // Page title in the browser tab + scroll to top on every page change
  useEffect(() => {
    const section = currentItem?.label || 'ERP';
    document.title = `${section} · ${appConfig.ORGANIZATION_NAME} HTD ERP`;
    window.scrollTo(0, 0);
  }, [location.pathname, currentItem?.label]);

  // Close the mobile drawer with the Escape key
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => e.key === 'Escape' && setSidebarOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    navigate(`/candidates?q=${encodeURIComponent(globalSearch.trim())}`);
    setGlobalSearch('');
    setSidebarOpen(false);
  };

  const dismissBanner = () => {
    setShowBanner(false);
    try {
      sessionStorage.setItem(BANNER_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const searchInput = (extraClass = '') => (
    <form onSubmit={handleGlobalSearch} className={`relative ${extraClass}`} role="search">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={globalSearch}
        onChange={(e) => setGlobalSearch(e.target.value)}
        placeholder="Search candidate ID, name, mobile..."
        aria-label="Search candidates"
        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-500 focus:bg-white focus:outline-none"
      />
    </form>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white text-slate-700 shadow-[2px_0_12px_rgba(15,34,62,0.04)] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Main navigation"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-4 py-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src={appConfig.LOGO}
                alt={appConfig.ORGANIZATION_NAME}
                className="h-12 w-12 shrink-0 rounded-full bg-white object-contain p-0.5 shadow-sm"
              />
              <img
                src={appConfig.LOGO_EMBLEM}
                alt="Disciples India"
                className="h-11 w-11 shrink-0 rounded-xl bg-white object-contain shadow-sm"
              />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-navy-900">{appConfig.ORGANIZATION_NAME}</div>
              <div className="mt-0.5 text-[10px] font-semibold text-accent-600">Disciples India • HTD ERP</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dashboard (program family) switcher */}
        <div className="border-b border-slate-200 px-3 py-3">
          <label htmlFor="dash-switch" className="mb-1 block px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Dashboard
          </label>
          <select
            id="dash-switch"
            value={activeDashboard}
            onChange={(e) => setActiveDashboard(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-accent-500 focus:outline-none"
          >
            {isAdmin && <option value="ALL">All dashboards</option>}
            {dashboards.map((d) => (
              <option key={d.DashboardCode} value={d.DashboardCode}>
                {d.DashboardCode} · {d.DashboardName}
              </option>
            ))}
          </select>
        </div>

        {/* Search inside the drawer on small screens */}
        <div className="border-b border-slate-200 px-3 py-3 sm:hidden">{searchInput()}</div>

        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {NAV_GROUPS.map((group) => {
            const items = visibleNav.filter((i) => i.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="mb-3">
                <div className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 hover:translate-x-0.5 ${
                            isActive
                              ? 'bg-accent-500 text-white shadow-sm shadow-accent-500/30'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1">{item.label}</span>
                        {item.module === 'followUps' && dueCount > 0 && (
                          <span className="rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-navy-900">
                            {dueCount}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="font-semibold text-navy-900">{user?.name}</div>
            <div className="mt-0.5 text-slate-500">{user?.role}</div>
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  previewMode ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
              <span className="text-[11px] text-slate-500">
                {previewMode ? 'Preview Mode (Demo)' : 'Live'}
              </span>
            </div>
          </div>
          <NavLink
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="mt-2 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-navy-900"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Candidate Registration Portal
          </NavLink>
        </div>
      </aside>

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Brand utility strip */}
        <div className="no-print hidden items-center justify-between bg-navy-800 px-6 py-1 text-[11px] text-slate-300 sm:flex">
          <span className="font-semibold tracking-wide text-amber-300">{appConfig.ORGANIZATION_NAME} · HTD Candidate ERP</span>
          <span>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Helpdesk {appConfig.PHONES[0]}
          </span>
        </div>

        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Current section name on phones (search lives in the drawer) */}
            <div className="min-w-0 sm:hidden">
              <div className="truncate text-sm font-bold text-navy-900">{currentItem?.label || 'HTD ERP'}</div>
              <div className="truncate text-[10px] text-slate-500">{appConfig.ORGANIZATION_NAME}</div>
            </div>
            {searchInput('hidden sm:block sm:w-72 md:w-96')}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {previewMode && (
              <span
                className="hidden items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 md:inline-flex"
                title="Demo data is kept in memory only and is cleared when the page is refreshed"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Preview Mode
              </span>
            )}

            {can('followUps', 'V') && (
              <button
                type="button"
                onClick={() => navigate('/follow-ups')}
                title="Follow-ups due today or overdue"
                aria-label={`Follow-ups due: ${dueCount}`}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {dueCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {dueCount}
                  </span>
                )}
              </button>
            )}

            <div className="hidden text-right sm:block">
              <div className="text-xs font-semibold text-slate-900">{user?.name}</div>
              <div className="text-[11px] text-slate-500">{user?.role}</div>
            </div>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="My profile"
              title="Edit my profile"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <UserRound className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Profile</span>
            </button>

            <button
              type="button"
              onClick={() => setPwOpen(true)}
              aria-label="Change password"
              title="Change my password"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Password</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="Logout"
              title="Logout"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
        <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />

        {/* Security Notice Banner (AUTH-04) — dismissible for the current browser session */}
        {showBanner && (
          <div className="no-print flex items-center justify-center gap-2 border-b border-navy-100 bg-navy-50/70 px-4 py-1.5 text-[11px] text-navy-700 sm:px-6">
            <span className="text-center">
              Protected Access: First-time logins require Super Admin approval &amp; tab permissions. Approved employees can update granted tabs; only Super Admin can delete records.
            </span>
            <button
              type="button"
              onClick={dismissBanner}
              className="shrink-0 rounded p-0.5 text-navy-500 hover:bg-navy-100 hover:text-navy-800"
              aria-label="Dismiss notice"
              title="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Page Content */}
        <main id="main-content" tabIndex={-1} className="flex-1 p-3 outline-none sm:p-6">
          {noDashboard ? (
            <div className="mx-auto mt-10 max-w-md rounded-xl border border-amber-200 bg-amber-50 p-5 text-center text-sm text-amber-900">
              <div className="mb-1 font-bold">No dashboard assigned yet</div>
              Please ask your admin to assign a dashboard to your account, then sign in again.
            </div>
          ) : (
            <Outlet />
          )}
        </main>

        <div className="mt-auto">
          <AppFooter />
        </div>
      </div>
    </div>
  );
}
