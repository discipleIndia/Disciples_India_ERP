import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { masterService } from '../services/masterService';
import { DEFAULT_DASHBOARDS } from '../config/seedData';
import { ROLES } from '../utils/constants';
import { setApiDashboard, setApiDashboards } from '../services/apiClient';

const STORAGE_KEY = 'htd_erp_active_dashboard';
const DashboardContext = createContext(null);

/** Modules that exist only in the full "Banking & Finance" lifecycle (L1/L2 → Offer → Program fee). */
const FULL_FLOW_ONLY_MODULES = ['interviews', 'offers', 'payments', 'banks'];

export function DashboardProvider({ children }) {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.ADMIN_HR;
  const assignedKey = (user?.assigned || []).join(',');
  const [dashboards, setDashboards] = useState(DEFAULT_DASHBOARDS);
  const [active, setActive] = useState(() => {
    let saved = 'ALL';
    try {
      saved = localStorage.getItem(STORAGE_KEY) || 'ALL';
    } catch {
      // ignore
    }
    setApiDashboard(saved); // before any child page fires its first request
    return saved;
  });

  useEffect(() => {
    if (!user) return;
    masterService
      .getDashboards()
      .then((d) => d && d.length && setDashboards(d))
      .catch(() => {});
  }, [user]);

  // keep the API layer in step with the selected dashboard (also on first load / after refresh)
  // Only admins see every dashboard; staff see just the ones assigned to them
  const visible = useMemo(() => {
    const live = dashboards.filter((d) => d.Active !== false);
    if (!user || isAdmin) return live;
    const mine = assignedKey ? assignedKey.split(',') : [];
    return live.filter((d) => mine.includes(d.DashboardCode));
  }, [dashboards, user, isAdmin, assignedKey]);

  useEffect(() => {
    setApiDashboards(visible);
  }, [visible]);

  // effective selection: admin may use ALL; staff are always on one of their own dashboards
  const effective = useMemo(() => {
    if (visible.some((d) => d.DashboardCode === active)) return active;
    if (isAdmin || !user) return 'ALL';
    return visible[0]?.DashboardCode || 'NONE';
  }, [visible, active, isAdmin, user]);

  useEffect(() => {
    setApiDashboard(effective);
  }, [effective]);

  const setActiveDashboard = useCallback((code) => {
    setApiDashboard(code);
    setActive(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(() => {
    const info = visible.find((d) => d.DashboardCode === effective) || null;
    const activeCode = info ? effective : (isAdmin || !user ? 'ALL' : 'NONE');
    const isShortFlow = Boolean(info) && !info.FullFlow;
    return {
      dashboards: visible,
      isAdmin,
      noDashboard: Boolean(user) && !isAdmin && visible.length === 0,
      activeDashboard: activeCode,
      activeInfo: info,
      isShortFlow,
      setActiveDashboard,
      isModuleInFlow: (moduleKey) => !(isShortFlow && FULL_FLOW_ONLY_MODULES.includes(moduleKey)),
      /** true when a record (candidate / program) belongs to the selected dashboard */
      matches: (code) => activeCode === 'ALL' || !code || code === activeCode,
    };
  }, [visible, effective, isAdmin, user, setActiveDashboard]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside DashboardProvider');
  return ctx;
}
