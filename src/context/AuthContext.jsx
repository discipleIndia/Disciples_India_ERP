import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { setApiSession } from '../services/apiClient';
import { masterService } from '../services/masterService';
import { invalidateMasterCache } from '../hooks/useMasterData';
import { isAppsScriptConfigured } from '../config/appConfig';
import { hasPermission } from '../utils/constants';

const SESSION_STORAGE_KEY = 'htd_erp_session_v1';

const AuthContext = createContext(null);

function loadInitialSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { user: null, previewMode: !isAppsScriptConfigured() };
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user || null,
      // A configured (production) site always talks to the real Google Sheet - demo mode is only for unconfigured local use
      previewMode: isAppsScriptConfigured() ? false : true,
    };
  } catch {
    return { user: null, previewMode: !isAppsScriptConfigured() };
  }
}

export function AuthProvider({ children }) {
  const [initial] = useState(() => {
    const session = loadInitialSession();
    // Prime the API session synchronously so child components that fetch data on
    // their first render (after a page refresh) use the correct mode & identity.
    setApiSession(session);
    return session;
  });
  const [user, setUser] = useState(initial.user);
  const [previewMode, setPreviewMode] = useState(initial.previewMode);

  useEffect(() => {
    setApiSession({ user, previewMode });
    try {
      // Only stores non-sensitive session identity & preview preference (never candidate data)
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user, previewMode }));
    } catch {
      // Ignore storage quota errors
    }
  }, [user, previewMode]);

  const togglePreviewMode = useCallback((nextVal) => {
    if (isAppsScriptConfigured()) return; // demo mode is disabled once the Apps Script URL is configured
    setPreviewMode(Boolean(nextVal));
    setApiSession({ user, previewMode: Boolean(nextVal) });
  }, [user]);

  const login = useCallback(async ({ email, password, usePreview }) => {
    const activePreview = isAppsScriptConfigured() ? false : (typeof usePreview === 'boolean' ? usePreview : previewMode);
    setApiSession({ user: null, previewMode: activePreview });
    setPreviewMode(activePreview);

    const emp = await masterService.login({ email, password });
    const rawMods = emp.AllowedModules;
    const allowedModules = Array.isArray(rawMods)
      ? rawMods
      : rawMods
      ? String(rawMods).split(',').map((s) => s.trim()).filter(Boolean)
      : null;

    const sessionUser = {
      employeeId: emp.EmployeeID,
      name: emp.Name,
      email: emp.Email,
      phone: emp.Phone ? String(emp.Phone) : '',
      role: emp.Role,
      allowedModules,
      assigned: String(emp.AssignedPrograms || '').split(',').map((s) => s.trim()).filter(Boolean),
      // Server-issued session token (Live mode). Required by Apps Script for every staff request.
      token: emp.SessionToken || undefined,
    };
    setApiSession({ user: sessionUser, previewMode: activePreview });
    invalidateMasterCache(); // never show master data cached from another session / mode
    setUser(sessionUser);
    return sessionUser;
  }, [previewMode]);

  const updateProfile = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const registerEmployee = useCallback(async (payload) => {
    setApiSession({ user: null, previewMode });
    return masterService.registerEmployee(payload);
  }, [previewMode]);

  const logout = useCallback(() => {
    invalidateMasterCache();
    setUser(null);
    setApiSession({ user: null, previewMode });
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [previewMode]);

  // Apps Script reports an expired / invalid session -> sign out cleanly
  useEffect(() => {
    const onExpired = () => {
      if (!user) return;
      logout();
      toast.error('Your session has expired. Please sign in again.', { id: 'session-expired' });
    };
    window.addEventListener('htd:session-expired', onExpired);
    return () => window.removeEventListener('htd:session-expired', onExpired);
  }, [user, logout]);

  const can = useCallback(
    (moduleKey, action = 'V') => {
      if (!user?.role) return false;
      return hasPermission(user.role, moduleKey, action, user.allowedModules);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        previewMode,
        isConfigured: isAppsScriptConfigured(),
        login,
        registerEmployee,
        updateProfile,
        logout,
        togglePreviewMode,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
