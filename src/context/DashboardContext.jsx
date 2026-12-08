import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { masterService } from '../services/masterService';
import { DEFAULT_DASHBOARDS } from '../config/seedData';
import { setApiDashboard, setApiDashboards } from '../services/apiClient';

const STORAGE_KEY = 'htd_erp_active_dashboard';
const DashboardContext = createContext(null);

/** Modules that exist only in the full "Banking & Finance" lifecycle (L1/L2 → Offer → Program fee). */
const FULL_FLOW_ONLY_MODULES = ['interviews', 'offers', 'payments', 'banks'];

export function DashboardProvider({ children }) {
  const { user } = useAuth();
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
  useEffect(() => {
    setApiDashboards(dashboards);
  }, [dashboards]);

  useEffect(() => {
    setApiDashboard(dashboards.some((d) => d.DashboardCode === active) ? active : 'ALL');
  }, [active, dashboards]);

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
    const info = dashboards.find((d) => d.DashboardCode === active) || null;
    const activeCode = info ? active : 'ALL';
    const isShortFlow = Boolean(info) && !info.FullFlow;
    return {
      dashboards: dashboards.filter((d) => d.Active !== false),
      activeDashboard: activeCode,
      activeInfo: info,
      isShortFlow,
      setActiveDashboard,
      isModuleInFlow: (moduleKey) => !(isShortFlow && FULL_FLOW_ONLY_MODULES.includes(moduleKey)),
      /** true when a record (candidate / program) belongs to the selected dashboard */
      matches: (code) => activeCode === 'ALL' || !code || code === activeCode,
    };
  }, [dashboards, active, setActiveDashboard]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside DashboardProvider');
  return ctx;
}
