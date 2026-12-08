import React, { useEffect, useState } from 'react';
import { Building2, BookOpen, CheckCircle2, ShieldCheck, Trash2, UserCog, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { candidateService } from '../services/candidateService';
import { invalidateMasterCache, useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { Card, PageHeader, StatusBadge } from '../components/common/UIPrimitives';
import { ALL_MODULES, getDefaultModulesForRole, ROLE_LIST, ROLES, roleLabel } from '../utils/constants';

export function BanksPage() {
  const { banks, refresh } = useMasterData();
  // Master screens always fetch fresh data (e.g. new staff sign-ups awaiting approval)
  useEffect(() => {
    refresh();
  }, [refresh]);
  const { can } = useAuth();
  const [candidates, setCandidates] = useState([]);
  const [form, setForm] = useState({
    BankID: '',
    BankName: '',
    ProjectName: '',
    Location: '',
    ContactPerson: '',
    ContactEmail: '',
    ContactNumber: '',
    Status: 'Active',
  });

  useEffect(() => {
    candidateService.list({ page: 1, pageSize: 200 }).then((r) => setCandidates(r?.items || [])).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await masterService.saveBankPartner(form);
      invalidateMasterCache();
      await refresh();
      toast.success('Bank partner saved');
      setForm({ BankID: '', BankName: '', ProjectName: '', Location: '', ContactPerson: '', ContactEmail: '', ContactNumber: '', Status: 'Active' });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Bank Partners & Deployment Allocation" subtitle="Dynamic bank partners and projects — zero hardcoded bank names" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {can('banks', 'C') && (
          <Card title={form.BankID ? `Edit ${form.BankID}` : 'Add Bank Partner'}>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input type="text" required placeholder="Bank Name *" value={form.BankName} onChange={(e) => setForm((f) => ({ ...f, BankName: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="text" required placeholder="Project Name *" value={form.ProjectName} onChange={(e) => setForm((f) => ({ ...f, ProjectName: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="text" placeholder="Location" value={form.Location} onChange={(e) => setForm((f) => ({ ...f, Location: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="text" placeholder="Contact Person" value={form.ContactPerson} onChange={(e) => setForm((f) => ({ ...f, ContactPerson: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="email" placeholder="Contact Email" value={form.ContactEmail} onChange={(e) => setForm((f) => ({ ...f, ContactEmail: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="tel" placeholder="Contact Number" value={form.ContactNumber} onChange={(e) => setForm((f) => ({ ...f, ContactNumber: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select value={form.Status} onChange={(e) => setForm((f) => ({ ...f, Status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white">
                <Building2 className="h-4 w-4" /> Save Bank Partner
              </button>
            </form>
          </Card>
        )}

        <div className={can('banks', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <Card title="Partner Directory & Candidate Allocation">
            <div className="space-y-3">
              {banks.map((b) => {
                const allocated = candidates.filter((c) => c.BankID === b.BankID);
                const deployed = allocated.filter((c) => c.DeploymentStatus === 'Deployed');
                const completed = allocated.filter((c) => c.TrainingStatus === 'Completed');
                return (
                  <div key={b.BankID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-navy-700">{b.BankID}</span>
                        <span className="font-bold text-slate-900">{b.BankName}</span>
                        <span className="text-slate-500">— {b.ProjectName}</span>
                        <StatusBadge value={b.Status} />
                      </div>
                      <div className="mt-1 text-slate-600">
                        {b.Location} • Contact: {b.ContactPerson} ({b.ContactNumber})
                      </div>
                      <div className="mt-1 font-medium text-navy-800">
                        Allocated: {allocated.length} • Training Completed: {completed.length} • Deployed: {deployed.length}
                      </div>
                    </div>
                    {can('banks', 'E') && (
                      <button type="button" onClick={() => setForm(b)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                        Edit
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Counsellor ids of a program: the multi-list plus the legacy single id. */
const counsellorIdsOf = (p) => {
  const ids = String(p?.CounsellorIDs || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (p?.CounsellorID && !ids.includes(p.CounsellorID)) ids.unshift(p.CounsellorID);
  return ids;
};

/** Tick one or more employees; the first ticked one is the main counsellor for slots. */
function CounsellorPicker({ options, value, onChange, highlightDash }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-slate-300 bg-white p-2">
      {options.length === 0 && <p className="text-[11px] text-slate-500">No approved employees yet.</p>}
      {options.map((c) => (
        <label key={c.EmployeeID} className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-slate-50">
          <input type="checkbox" checked={value.includes(c.EmployeeID)} onChange={() => toggle(c.EmployeeID)} />
          <span className="font-medium text-slate-800">{c.Name}</span>
          <span className="text-slate-500">· {c.Role}</span>
          {highlightDash && String(c.AssignedPrograms || '').split(',').includes(highlightDash) ? <span className="text-amber-600">★</span> : null}
          {value[0] === c.EmployeeID && value.length > 1 ? <span className="ml-auto rounded bg-slate-100 px-1.5 text-[10px] text-slate-700">main</span> : null}
        </label>
      ))}
    </div>
  );
}

const EMPTY_PROGRAM = {
  ProgramCode: '',
  Name: '',
  Description: '',
  Duration: '4 Months',
  Eligibility: '',
  AssessmentRequired: true,
  TrainingDurationMonths: 4,
  Active: true,
  DashboardCode: '',
  CounsellorID: '',
  CounsellorIDs: [],
  CounsellorName: '',
  ApplicationFee: 0,
  ProgramFee: 0,
  IsOther: false,
};

export function ProgramsPage() {
  const { programs, programCounsellors, refresh } = useMasterData();
  const [dashboards, setDashboards] = useState([]);
  const [filterDash, setFilterDash] = useState('ALL');
  const [saving, setSaving] = useState(false);
  // Master screens always fetch fresh data (e.g. new staff sign-ups awaiting approval)
  useEffect(() => {
    refresh();
    masterService.getDashboards().then((d) => setDashboards(d || [])).catch(() => {});
  }, [refresh]);
  const { can } = useAuth();
  const [bulk, setBulk] = useState({ DashboardCode: '', CounsellorIDs: [], overwrite: true });
  const [bulkBusy, setBulkBusy] = useState(false);
  const [form, setForm] = useState(EMPTY_PROGRAM);
  const editing = Boolean(form.ProgramCode && programs.some((p) => p.ProgramCode === form.ProgramCode));

  const nextProgramCode = (dashCode) => {
    if (!dashCode) return '';
    const pat = new RegExp(`^${dashCode}-(\\d+)$`);
    const max = programs.reduce((m, p) => {
      const hit = String(p.ProgramCode).match(pat);
      return hit ? Math.max(m, parseInt(hit[1], 10)) : m;
    }, 0);
    return `${dashCode}-${String(max + 1).padStart(2, '0')}`;
  };

  // Counsellors registered for this dashboard are listed first
  const sortedCounsellors = [...programCounsellors].sort((a, b) => {
    const has = (e) => String(e.AssignedPrograms || '').split(',').includes(form.DashboardCode) ? 0 : 1;
    return has(a) - has(b) || String(a.Name).localeCompare(String(b.Name));
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.DashboardCode) return toast.error('Please select a dashboard for this program.');
    setSaving(true);
    try {
      const ids = Array.isArray(form.CounsellorIDs) ? form.CounsellorIDs : counsellorIdsOf(form);
      const counsellor = programCounsellors.find((c) => c.EmployeeID === ids[0]);
      const code = (form.ProgramCode || '').trim() || nextProgramCode(form.DashboardCode);
      await masterService.saveProgram({
        ...form,
        ProgramCode: code,
        Name: form.Name.trim(),
        CounsellorID: ids[0] || '',
        CounsellorIDs: ids,
        CounsellorName: counsellor?.Name || '',
        ApplicationFee: Number(form.ApplicationFee) || 0,
        ProgramFee: Number(form.ProgramFee) || 0,
      });
      invalidateMasterCache();
      await refresh();
      toast.success(`Program ${code} saved`);
      setForm(EMPTY_PROGRAM);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProgram = async (code) => {
    if (!window.confirm(`Delete program ${code}? Candidates already linked to it keep their records.`)) return;
    try {
      await masterService.deleteProgram(code);
      invalidateMasterCache();
      await refresh();
      toast.success(`Deleted program ${code}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const visible = programs.filter((p) => filterDash === 'ALL' || (p.DashboardCode || '') === filterDash);
  const dashName = (code) => dashboards.find((d) => d.DashboardCode === code)?.DashboardName || code || 'Unassigned';
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programs & Dashboards"
        subtitle="Add programs under a dashboard, assign the counsellor (from registered employees) and set fees — students see them in the 'Program Interested' dropdown instantly"
      />
      {can('programs', 'C') && (
        <Card title="Assign counsellor to a whole dashboard" subtitle="Tick the employees who handle this dashboard — every candidate who registers for one of its courses is e-mailed to all of them, and the candidate's e-mail lists them with name and phone">
          <div className="flex flex-wrap items-end gap-3 text-xs">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block font-medium text-slate-700">Dashboard</label>
              <select
                value={bulk.DashboardCode}
                onChange={(e) => {
                  const code = e.target.value;
                  const first = programs.find((p) => (p.DashboardCode || '') === code && counsellorIdsOf(p).length);
                  setBulk((b) => ({ ...b, DashboardCode: code, CounsellorIDs: first ? counsellorIdsOf(first) : [] }));
                }}
                className={input}
              >
                <option value="">Select dashboard…</option>
                {dashboards.map((d) => (
                  <option key={d.DashboardCode} value={d.DashboardCode}>{d.DashboardName} ({d.DashboardCode})</option>
                ))}
              </select>
            </div>
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block font-medium text-slate-700">Counsellors / Staff (tick one or more)</label>
<CounsellorPicker options={programCounsellors} value={bulk.CounsellorIDs} onChange={(v) => setBulk((b) => ({ ...b, CounsellorIDs: v }))} highlightDash={bulk.DashboardCode} />
            </div>
            <label className="inline-flex items-center gap-1.5 pb-2 text-slate-600">
              <input type="checkbox" checked={bulk.overwrite} onChange={(e) => setBulk((b) => ({ ...b, overwrite: e.target.checked }))} />
              Replace existing assignments
            </label>
            <button
              type="button"
              disabled={bulkBusy || !bulk.DashboardCode || bulk.CounsellorIDs.length === 0}
              onClick={async () => {
                setBulkBusy(true);
                try {
                  const r = await masterService.assignDashboardCounsellor({ DashboardCode: bulk.DashboardCode, CounsellorIDs: bulk.CounsellorIDs, overwrite: bulk.overwrite });
                  toast.success(`${bulk.CounsellorIDs.length} counsellor(s) assigned to ${r.updated} course(s)`);
                  invalidateMasterCache();
                  refresh();
                } catch (err) {
                  toast.error(err.message || 'Could not assign counsellor');
                } finally {
                  setBulkBusy(false);
                }
              }}
              className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
            >
              {bulkBusy ? 'Assigning…' : 'Assign to all courses'}
            </button>
          </div>
          {programCounsellors.length === 0 && (
            <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800">
              No approved employees yet. Ask your counsellors to use <strong>First-Time Registration</strong> on the login page, then approve them in <strong>Employees</strong>.
            </p>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {can('programs', 'C') && (
          <Card title={editing ? `Edit Program ${form.ProgramCode}` : 'Add Program'}>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Dashboard *</label>
                <select
                  required
                  value={form.DashboardCode}
                  onChange={(e) => setForm((f) => ({ ...f, DashboardCode: e.target.value }))}
                  className={input}
                >
                  <option value="">Select dashboard…</option>
                  {dashboards.map((d) => (
                    <option key={d.DashboardCode} value={d.DashboardCode}>
                      {d.DashboardName} ({d.DashboardCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Program Name *</label>
                <input type="text" required value={form.Name} onChange={(e) => setForm((f) => ({ ...f, Name: e.target.value }))} className={input} />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Program ID</label>
                <input
                  type="text"
                  readOnly={editing}
                  placeholder={form.DashboardCode ? `Auto: ${nextProgramCode(form.DashboardCode)}` : 'Auto after choosing dashboard'}
                  value={form.ProgramCode}
                  onChange={(e) => setForm((f) => ({ ...f, ProgramCode: e.target.value.toUpperCase() }))}
                  className={`${input} font-mono ${editing ? 'bg-slate-50' : ''}`}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Counsellors (tick one or more)</label>
<CounsellorPicker options={sortedCounsellors} value={Array.isArray(form.CounsellorIDs) ? form.CounsellorIDs : counsellorIdsOf(form)} onChange={(v) => setForm((f) => ({ ...f, CounsellorIDs: v }))} highlightDash={form.DashboardCode} />
                <p className="mt-1 text-[11px] text-slate-500">★ = registered for this dashboard. Everyone ticked gets the candidate's e-mail; the first one ticked is the main counsellor for slots.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Application Fee (₹)</label>
                  <input type="number" min={0} value={form.ApplicationFee} onChange={(e) => setForm((f) => ({ ...f, ApplicationFee: e.target.value }))} className={input} />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Program Fee (₹)</label>
                  <input type="number" min={0} value={form.ProgramFee} onChange={(e) => setForm((f) => ({ ...f, ProgramFee: e.target.value }))} className={input} />
                </div>
              </div>
              <textarea rows={2} placeholder="Description (optional)" value={form.Description} onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Duration label" value={form.Duration} onChange={(e) => setForm((f) => ({ ...f, Duration: e.target.value }))} className={input} />
                <input type="number" min={0} max={12} placeholder="Months" value={form.TrainingDurationMonths} onChange={(e) => setForm((f) => ({ ...f, TrainingDurationMonths: Number(e.target.value) }))} className={input} />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={String(form.IsOther) === 'true'} onChange={(e) => setForm((f) => ({ ...f, IsOther: e.target.checked }))} />
                <span>“Other” option — student types their own course</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={Boolean(form.AssessmentRequired)} onChange={(e) => setForm((f) => ({ ...f, AssessmentRequired: e.target.checked }))} />
                <span>Employability Test Required</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={String(form.Active) !== 'false'} onChange={(e) => setForm((f) => ({ ...f, Active: e.target.checked }))} />
                <span>Active (shown to students)</span>
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white disabled:opacity-60">
                  <BookOpen className="h-4 w-4" /> {saving ? 'Saving…' : editing ? 'Update Program' : 'Save Program'}
                </button>
                {(editing || form.Name) && (
                  <button type="button" onClick={() => setForm(EMPTY_PROGRAM)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700">
                    Clear
                  </button>
                )}
              </div>
            </form>
          </Card>
        )}

        <div className={can('programs', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <Card
            title={`Programs (${visible.length})`}
            headerRight={
              <select value={filterDash} onChange={(e) => setFilterDash(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs" aria-label="Filter by dashboard">
                <option value="ALL">All dashboards</option>
                {dashboards.map((d) => (
                  <option key={d.DashboardCode} value={d.DashboardCode}>
                    {d.DashboardCode} · {d.DashboardName}
                  </option>
                ))}
              </select>
            }
          >
            <div className="space-y-2">
              {visible.map((p) => (
                <div key={p.ProgramCode} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-navy-700">{p.ProgramCode}</span>
                      <span className="font-bold text-slate-900">{p.Name}</span>
                      <StatusBadge value={String(p.Active) !== 'false' ? 'Active' : 'Inactive'} />
                    </div>
                    <p className="mt-1 text-slate-500">
                      {dashName(p.DashboardCode)} • Counsellor(s): <span className="font-medium text-slate-700">{(p.Counsellors && p.Counsellors.length ? p.Counsellors.map((c) => c.Name).join(', ') : p.CounsellorName) || 'Not assigned'}</span>
                      {Number(p.ApplicationFee) > 0 && <> • App fee ₹{Number(p.ApplicationFee).toLocaleString('en-IN')}</>}
                      {Number(p.ProgramFee) > 0 && <> • Program fee ₹{Number(p.ProgramFee).toLocaleString('en-IN')}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {can('programs', 'E') && (
                      <button type="button" onClick={() => { setForm({ ...EMPTY_PROGRAM, ...p, CounsellorIDs: counsellorIdsOf(p) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                        Edit
                      </button>
                    )}
                    {can('programs', 'D') && (
                      <button type="button" onClick={() => handleDeleteProgram(p.ProgramCode)} className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50" title="Delete Program (Super Admin Only)" aria-label={`Delete ${p.ProgramCode}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {visible.length === 0 && <p className="py-6 text-center text-xs text-slate-500">No programs in this dashboard yet.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const { employees, refresh } = useMasterData();
  // Master screens always fetch fresh data (e.g. new staff sign-ups awaiting approval)
  useEffect(() => {
    refresh();
  }, [refresh]);
  const { user, can } = useAuth();
  const { dashboards: dashList } = useDashboard();
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const parseAssigned = (v) => (Array.isArray(v) ? v : String(v || '').split(',').map((x) => x.trim()).filter(Boolean));
  const toggleDash = (code) =>
    setForm((f) => {
      const cur = parseAssigned(f.AssignedPrograms);
      return { ...f, AssignedPrograms: cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code] };
    });

  const [form, setForm] = useState({
    EmployeeID: '',
    Name: '',
    Email: '',
    Phone: '',
    Role: ROLE_LIST[1],
    Password: '',
    Active: true,
    ApprovalStatus: 'Approved',
    AllowedModules: getDefaultModulesForRole(ROLE_LIST[1]),
    AssignedPrograms: [],
  });

  const parseModules = (val) => {
    if (Array.isArray(val)) return val;
    if (!val) return [];
    if (val === '*') return ALL_MODULES.map((m) => m.key);
    return String(val).split(',').map((s) => s.trim()).filter(Boolean);
  };

  const toggleModule = (modKey) => {
    setForm((f) => {
      const has = f.AllowedModules.includes(modKey);
      return {
        ...f,
        AllowedModules: has
          ? f.AllowedModules.filter((m) => m !== modKey)
          : [...f.AllowedModules, modKey],
      };
    });
  };

  const chooseAllModules = () => {
    setForm((f) => ({
      ...f,
      AllowedModules: ALL_MODULES.map((m) => m.key),
    }));
  };

  const clearAllModules = () => {
    setForm((f) => ({ ...f, AllowedModules: [] }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await masterService.saveEmployee({
        ...form,
        AssignedPrograms: parseAssigned(form.AssignedPrograms).join(','),
        AllowedModules:
          form.AllowedModules.length === ALL_MODULES.length
            ? '*'
            : form.AllowedModules.join(','),
      });
      invalidateMasterCache();
      await refresh();
      toast.success('Employee & tab access permissions saved');
      setForm({
        EmployeeID: '',
        Name: '',
        Email: '',
        Phone: '',
        Role: ROLE_LIST[1],
        Password: '',
        Active: true,
        ApprovalStatus: 'Approved',
        AllowedModules: getDefaultModulesForRole(ROLE_LIST[1]),
    AssignedPrograms: [],
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleApproval = async (emp, status) => {
    try {
      const mods = emp.AllowedModules
        ? emp.AllowedModules
        : getDefaultModulesForRole(emp.Role).join(',');
      await masterService.approveEmployee({
        EmployeeID: emp.EmployeeID,
        ApprovalStatus: status,
        Role: emp.Role,
        AllowedModules: mods,
      });
      invalidateMasterCache();
      await refresh();
      toast.success(`${emp.Name} ${status === 'Approved' ? 'approved & activated' : 'rejected'}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pendingEmployees = employees.filter((e) => (e.ApprovalStatus || 'Approved') === 'Pending');
  const allSelected = form.AllowedModules.length === ALL_MODULES.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Portal — Employees, Approvals & Tab Access"
        subtitle="Approve first-time employee logins, choose allowed tabs (or Choose All), and manage role access. Only Super Admin can delete records."
      />

      {/* Pending First-Time Approvals Queue */}
      {isSuperAdmin && pendingEmployees.length > 0 && (
        <Card
          title={`Pending First-Time Login Approvals (${pendingEmployees.length})`}
          subtitle="Review new employee sign-ups, customize their tabs if needed, and approve access"
          className="border-amber-300 bg-amber-50/40"
        >
          <div className="space-y-3">
            {pendingEmployees.map((emp) => (
              <div key={emp.EmployeeID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-navy-900">{emp.Name}</span>
                    <StatusBadge value="Pending" />
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">Requested: {emp.Role}</span>
                  </div>
                  <div className="mt-1 text-slate-600">{emp.Email} • {emp.Phone}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...emp,
                        Password: '',
                        Active: true,
                        ApprovalStatus: 'Approved',
                        AllowedModules: getDefaultModulesForRole(emp.Role),
                      })
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Customize Tabs
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproval(emp, 'Approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproval(emp, 'Rejected')}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {isSuperAdmin && can('employees', 'C') && (
          <Card
            className="lg:col-span-2"
            title={form.EmployeeID ? `Edit & Grant Access — ${form.Name}` : 'Add Employee & Grant Tab Access'}
          >
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input type="text" required placeholder="Full Name *" value={form.Name} onChange={(e) => setForm((f) => ({ ...f, Name: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="email" required placeholder="Work Email *" value={form.Email} onChange={(e) => setForm((f) => ({ ...f, Email: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="tel" required maxLength={10} placeholder="10-Digit Mobile *" value={form.Phone} onChange={(e) => setForm((f) => ({ ...f, Phone: e.target.value.replace(/\D/g, '') }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <input type="password" placeholder={form.EmployeeID ? 'New Password (optional)' : 'Password *'} required={!form.EmployeeID} value={form.Password} onChange={(e) => setForm((f) => ({ ...f, Password: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Role</label>
                  <select
                    value={form.Role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setForm((f) => ({
                        ...f,
                        Role: nextRole,
                        AllowedModules: getDefaultModulesForRole(nextRole),
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    {[...ROLE_LIST, ...(form.Role && !ROLE_LIST.includes(form.Role) ? [form.Role] : [])].map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Approval Status</label>
                  <select
                    value={form.ApprovalStatus}
                    onChange={(e) => setForm((f) => ({ ...f, ApprovalStatus: e.target.value, Active: e.target.value === 'Approved' }))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {/* Granular Tab / Module Access with Choose All */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-navy-900">Allowed Portal Tabs ({form.AllowedModules.length}/{ALL_MODULES.length})</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={allSelected ? clearAllModules : chooseAllModules}
                      className="rounded-md bg-navy-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-navy-800"
                    >
                      {allSelected ? 'Clear All' : 'Choose All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, AllowedModules: getDefaultModulesForRole(f.Role) }))}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Role Default
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_MODULES.map((m) => {
                    const checked = form.AllowedModules.includes(m.key);
                    return (
                      <label
                        key={m.key}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] ${
                          checked ? 'border-navy-500 bg-white font-semibold text-navy-900' : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(m.key)}
                        />
                        <span className="truncate">{m.label}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] text-slate-500">
                  Note: Granted employees can view, add, edit and delete records in these tabs. Every delete is saved in the "DeletedRecords" sheet so the admin can restore it. Counselling / follow-up / L1 / L2 history can only be deleted by the admin.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-1 text-xs font-semibold text-slate-800">Dashboards this person can see</div>
                <p className="mb-2 text-[10px] text-slate-500">Staff only see data of the dashboards ticked here. Admin accounts always see all dashboards.</p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {dashList.map((d) => (
                    <label key={d.DashboardCode} className="flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px]">
                      <input type="checkbox" checked={parseAssigned(form.AssignedPrograms).includes(d.DashboardCode)} onChange={() => toggleDash(d.DashboardCode)} />
                      <span className="truncate">{d.DashboardName}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2">
                <input type="checkbox" checked={String(form.Active) !== 'false'} onChange={(e) => setForm((f) => ({ ...f, Active: e.target.checked }))} />
                <span>Account Active</span>
              </label>

              <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                <UserCog className="h-4 w-4" /> {form.EmployeeID ? 'Save & Approve Access' : 'Create Employee'}
              </button>
            </form>
          </Card>
        )}

        <div className={isSuperAdmin ? 'lg:col-span-3' : 'lg:col-span-5'}>
          <Card title="Registered Staff & Tab Permissions">
            <div className="space-y-3">
              {employees.map((emp) => {
                const mods = parseModules(emp.AllowedModules);
                return (
                  <div key={emp.EmployeeID} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-navy-700">{emp.EmployeeID}</span>
                        <span className="font-bold text-slate-900">{emp.Name}</span>
                        <StatusBadge value={emp.ApprovalStatus || 'Approved'} />
                        <StatusBadge value={String(emp.Active) !== 'false' ? 'Active' : 'Inactive'} />
                      </div>
                      <div className="text-slate-600">{emp.Role} • {emp.Email} • {emp.Phone}</div>
                      <div className="text-[11px] text-slate-500">Dashboards: {emp.Role === ROLES.SUPER_ADMIN || emp.Role === ROLES.ADMIN_HR ? 'All' : parseAssigned(emp.AssignedPrograms).join(', ') || 'None assigned'}</div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>
                          {emp.Role === ROLES.SUPER_ADMIN || emp.AllowedModules === '*'
                            ? 'All Tabs + Delete Rights (Super Admin)'
                            : mods.length > 0
                            ? `${mods.length} Tab(s) Granted (View & Update)`
                            : 'No tabs granted yet'}
                        </span>
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...emp,
                            Password: '',
                            Active: String(emp.Active) !== 'false',
                            ApprovalStatus: emp.ApprovalStatus || 'Approved',
                            AssignedPrograms: parseAssigned(emp.AssignedPrograms),
                            AllowedModules:
                              mods.length > 0 ? mods : getDefaultModulesForRole(emp.Role),
                          })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                      >
                        Edit Profile &amp; Access
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
