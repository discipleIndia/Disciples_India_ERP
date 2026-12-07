import { useCallback, useEffect, useMemo, useState } from 'react';
import { masterService } from '../services/masterService';

let masterCache = {
  programs: null,
  banks: null,
  employees: null,
};

export function invalidateMasterCache() {
  masterCache = { programs: null, banks: null, employees: null };
}

export function useMasterData() {
  const [programs, setPrograms] = useState(masterCache.programs || []);
  const [banks, setBanks] = useState(masterCache.banks || []);
  const [employees, setEmployees] = useState(masterCache.employees || []);
  const [loading, setLoading] = useState(!masterCache.programs);
  const [error, setError] = useState(null);

  const refresh = useCallback(async (force = false) => {
    if (!force && masterCache.programs && masterCache.banks && masterCache.employees) {
      setPrograms(masterCache.programs);
      setBanks(masterCache.banks);
      setEmployees(masterCache.employees);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [progs, bnks, emps] = await Promise.all([
        masterService.getPrograms(),
        masterService.getBankPartners(),
        masterService.getEmployees(),
      ]);
      masterCache = { programs: progs, banks: bnks, employees: emps };
      setPrograms(progs);
      setBanks(bnks);
      setEmployees(emps);
    } catch (err) {
      setError(err.message || 'Failed to load master data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  // Derived lists are memoized so their identity is stable between renders
  // (pages use them in effect dependency arrays; new arrays every render caused form resets).
  const derived = useMemo(() => {
    const isActive = (e) => String(e.Active).toLowerCase() !== 'false';
    return {
      activePrograms: programs.filter((p) => String(p.Active).toLowerCase() !== 'false'),
      activeBanks: banks.filter((b) => String(b.Status || 'Active').toLowerCase() === 'active'),
      activeEmployees: employees.filter(isActive),
      counsellors: employees.filter((e) => e.Role === 'Counsellor' && isActive(e)),
      // People who can be assigned as the counsellor of a program (registered & approved staff)
      programCounsellors: employees.filter(
        (e) => ['Counsellor', 'Employee', 'Super Admin'].includes(e.Role) && isActive(e) && String(e.ApprovalStatus || 'Approved') === 'Approved'
      ),
      // Trainers: current "Employee" role plus the legacy "Trainer / Assessment Employee" role
      trainers: employees.filter(
        (e) => ['Trainer / Assessment Employee', 'Employee'].includes(e.Role) && isActive(e)
      ),
    };
  }, [programs, banks, employees]);

  const forceRefresh = useCallback(() => refresh(true), [refresh]);

  return {
    programs,
    banks,
    employees,
    ...derived,
    loading,
    error,
    refresh: forceRefresh,
  };
}
