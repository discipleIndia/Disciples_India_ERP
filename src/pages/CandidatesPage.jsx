import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Plus, Search, Filter, Edit3, Trash2, Printer, CalendarPlus, MessageSquarePlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { candidateService } from '../services/candidateService';
import { masterService } from '../services/masterService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { DataTable } from '../components/tables/DataTable';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { DEGREE_OPTIONS, OVERALL_STATUSES, PIPELINE_STAGES, TRAINING_STATUSES, stageLabel } from '../utils/constants';
import { formatDate } from '../utils/helpers';

export function CandidatesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { programs, banks, employees, counsellors } = useMasterData();
  const { activeDashboard } = useDashboard();

  const [candidates, setCandidates] = useState([]);
  const [joiningMap, setJoiningMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    search: searchParams.get('q') || '',
    programCode: '',
    bankId: '',
    qualification: '',
    counsellor: '',
    enquiryDate: '',
    stage: '',
    overallStatus: '',
    trainingStatus: '',
  });

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const activeFilterCount = Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length;

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [editModal, setEditModal] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, joiningList] = await Promise.all([
        candidateService.list({ ...filters, page: 1, pageSize: 200 }),
        can('joining', 'V') ? masterService.getJoining().catch(() => []) : Promise.resolve([]),
      ]);
      setCandidates(
        (res.items || []).filter(
          (c) => c.OverallStatus !== 'Rejected' && (activeDashboard === 'ALL' || !c.DashboardCode || c.DashboardCode === activeDashboard)
        )
      );
      const jMap = {};
      (joiningList || []).forEach((j) => {
        jMap[j.CandidateID] = j.JoiningDate;
      });
      setJoiningMap(jMap);
    } catch (err) {
      setError(err.message || 'Failed to load candidates');
    } finally {
      setLoading(false);
    }
  }, [filters, can, activeDashboard]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setFilters((prev) => ({ ...prev, search: q }));
  }, [searchParams]);

  const bankMap = useMemo(() => {
    const m = {};
    banks.forEach((b) => { m[b.BankID] = b.BankName; });
    return m;
  }, [banks]);

  const empMap = useMemo(() => {
    const m = {};
    employees.forEach((e) => { m[e.EmployeeID] = e.Name; });
    return m;
  }, [employees]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await candidateService.remove(deleteTarget.CandidateID, 'Removed from candidate directory');
      toast.success(`Deleted ${deleteTarget.CandidateID}`);
      setDeleteTarget(null);
      loadCandidates();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickSaveEdit = async (e) => {
    e.preventDefault();
    if (!editModal) return;
    setSavingEdit(true);
    try {
      await candidateService.update(editModal);
      toast.success(`Updated ${editModal.CandidateID}`);
      setEditModal(null);
      loadCandidates();
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'CandidateID',
        header: 'Candidate ID',
        cell: ({ row }) => (
          <Link to={`/candidates/${row.original.CandidateID}`} className="font-mono text-xs font-bold text-navy-700 hover:underline">
            {row.original.CandidateID}
          </Link>
        ),
      },
      {
        accessorKey: 'Name',
        header: 'Name',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-slate-900">{row.original.Name}</div>
            <div className="text-[11px] text-slate-500">{row.original.Email}</div>
          </div>
        ),
      },
      {
        accessorKey: 'Mobile',
        header: 'Mobile / WhatsApp',
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="font-medium text-slate-900">{row.original.Mobile}</div>
            {row.original.WhatsAppNo && row.original.WhatsAppNo !== row.original.Mobile && (
              <div className="text-[11px] text-emerald-700">WA: {row.original.WhatsAppNo}</div>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'ProgramCode',
        header: 'Program',
        cell: ({ row }) => {
          const p = programs.find((x) => x.ProgramCode === row.original.ProgramCode);
          return <span className="text-xs font-medium">{p?.Name || row.original.ProgramCode || '—'}</span>;
        },
      },
      {
        accessorKey: 'TestScore',
        header: 'Test Score',
        cell: ({ row }) =>
          row.original.TestScore !== undefined && row.original.TestScore !== '' ? (
            <span className="text-xs font-semibold text-navy-800">{row.original.TestScore}%</span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          ),
      },
      {
        accessorKey: 'SlotDate',
        header: 'Counselling Slot',
        cell: ({ row }) =>
          row.original.SlotDate ? (
            <span className="text-xs font-semibold text-navy-800">{row.original.SlotDate} · {row.original.SlotTime}</span>
          ) : (
            <span className="text-xs text-slate-400">Not booked</span>
          ),
      },
      {
        accessorKey: 'Qualification',
        header: 'Qualification & College',
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="font-medium text-slate-800">{row.original.Qualification || '—'}</div>
            <div className="text-[11px] text-slate-500">{row.original.College || '—'}</div>
          </div>
        ),
      },
      {
        accessorKey: 'CounselledBy',
        header: 'Counsellor',
        cell: ({ row }) => <span className="text-xs">{empMap[row.original.CounselledBy] || row.original.CounselledBy || '—'}</span>,
      },
      {
        accessorKey: 'PipelineStage',
        header: 'Current Stage',
        cell: ({ row }) => <StatusBadge value={row.original.PipelineStage} />,
      },
      {
        accessorKey: 'OverallStatus',
        header: 'Overall Status',
        cell: ({ row }) => <StatusBadge value={row.original.OverallStatus} />,
      },
      {
        id: 'JoiningDate',
        header: 'Joining Date',
        cell: ({ row }) => <span className="text-xs">{formatDate(joiningMap[row.original.CandidateID])}</span>,
      },
      {
        accessorKey: 'TrainingStatus',
        header: 'Training',
        cell: ({ row }) => <StatusBadge value={row.original.TrainingStatus} />,
      },
      {
        accessorKey: 'BankID',
        header: 'Bank Partner',
        cell: ({ row }) => <span className="text-xs font-medium">{bankMap[row.original.BankID] || '—'}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="View Full Profile"
                onClick={() => navigate(`/candidates/${c.CandidateID}`)}
                className="rounded-md p-1.5 text-navy-700 hover:bg-navy-50"
              >
                <Eye className="h-4 w-4" />
              </button>
              {can('candidates', 'E') && (
                <button
                  type="button"
                  title="Edit / Update Status"
                  onClick={() => setEditModal({ ...c })}
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              )}
              {can('followUps', 'C') && (
                <button
                  type="button"
                  title="Add Follow-up"
                  onClick={() => navigate(`/follow-ups?candidateId=${c.CandidateID}`)}
                  className="rounded-md p-1.5 text-amber-600 hover:bg-amber-50"
                >
                  <CalendarPlus className="h-4 w-4" />
                </button>
              )}
              {can('counselling', 'C') && (
                <button
                  type="button"
                  title="Add Counselling"
                  onClick={() => navigate(`/counselling?candidateId=${c.CandidateID}`)}
                  className="rounded-md p-1.5 text-sky-600 hover:bg-sky-50"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                title="Print Profile"
                onClick={() => navigate(`/candidates/${c.CandidateID}?print=1`)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Printer className="h-4 w-4" />
              </button>
              {can('candidates', 'D') && (
                <button
                  type="button"
                  title="Delete Candidate (Super Admin Only)"
                  onClick={() => setDeleteTarget(c)}
                  className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [programs, bankMap, empMap, joiningMap, navigate, can]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Candidate Directory"
        subtitle="All active candidates across the 11 pipeline stages (Rejected records are listed in Enquiries)"
        actions={
          can('enquiries', 'C') && (
            <Link
              to="/enquiries?mode=new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-600"
            >
              <Plus className="h-4 w-4" />
              New Enquiry
            </Link>
          )
        }
      />

      {/* Multi-Criteria Filters (CAND-02) */}
      <Card>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Filter className="h-3.5 w-3.5 text-navy-600" />
            Directory Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-accent-500 px-1.5 text-[10px] font-bold text-white">{activeFilterCount}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            aria-expanded={showMobileFilters}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 sm:hidden"
          >
            {showMobileFilters ? 'Hide filters' : 'More filters'}
          </button>
        </div>
        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 ${
            showMobileFilters ? '' : 'max-sm:[&>*:not(:first-child)]:hidden'
          }`}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ID, Name, Mobile, Email..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 py-1.5 pr-2.5 pl-8 text-xs focus:border-navy-500 focus:outline-none"
            />
          </div>
          <select
            value={filters.programCode}
            onChange={(e) => setFilters((f) => ({ ...f, programCode: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Programs</option>
            {programs.map((p) => (
              <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>
            ))}
          </select>
          <select
            value={filters.bankId}
            onChange={(e) => setFilters((f) => ({ ...f, bankId: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Bank Partners</option>
            {banks.map((b) => (
              <option key={b.BankID} value={b.BankID}>{b.BankName}</option>
            ))}
          </select>
          <select
            value={filters.stage}
            onChange={(e) => setFilters((f) => ({ ...f, stage: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Pipeline Stages</option>
            {PIPELINE_STAGES.map((s) => (
              <option key={s} value={s}>{stageLabel(s)}</option>
            ))}
          </select>
          <select
            value={filters.overallStatus}
            onChange={(e) => setFilters((f) => ({ ...f, overallStatus: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Active Statuses</option>
            {OVERALL_STATUSES.filter((s) => s !== 'Rejected').map((s) => (
              <option key={s} value={s}>{stageLabel(s)}</option>
            ))}
          </select>
          <select
            value={filters.trainingStatus}
            onChange={(e) => setFilters((f) => ({ ...f, trainingStatus: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Training Statuses</option>
            {TRAINING_STATUSES.map((s) => (
              <option key={s} value={s}>{stageLabel(s)}</option>
            ))}
          </select>
          <select
            value={filters.counsellor}
            onChange={(e) => setFilters((f) => ({ ...f, counsellor: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Counsellors</option>
            {counsellors.map((c) => (
              <option key={c.EmployeeID} value={c.EmployeeID}>{c.Name}</option>
            ))}
          </select>
          <select
            value={filters.qualification}
            onChange={(e) => setFilters((f) => ({ ...f, qualification: e.target.value }))}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          >
            <option value="">All Degrees / Qualifications</option>
            {DEGREE_OPTIONS.filter((d) => d !== 'Other').map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.enquiryDate}
            onChange={(e) => setFilters((f) => ({ ...f, enquiryDate: e.target.value }))}
            title="Filter by enquiry date"
            aria-label="Filter by enquiry date"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() =>
              setFilters({
                search: '',
                programCode: '',
                bankId: '',
                qualification: '',
                counsellor: '',
                enquiryDate: '',
                stage: '',
                overallStatus: '',
                trainingStatus: '',
              })
            }
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCandidates} />
      ) : (
        <DataTable
          data={candidates}
          columns={columns}
          hideSearch
          initialPageSize={15}
          emptyTitle="No candidates found"
          emptyDescription="Register an enquiry or clear your directory filters."
        />
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Candidate Record"
        message={`Are you sure you want to delete ${deleteTarget?.Name} (${deleteTarget?.CandidateID})? This action is logged in Activity History.`}
        confirmLabel="Delete Candidate"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleQuickSaveEdit} className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-navy-900">
              Update Candidate — {editModal.CandidateID}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Name</label>
                <input
                  type="text"
                  value={editModal.Name}
                  onChange={(e) => setEditModal((m) => ({ ...m, Name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mobile</label>
                <input
                  type="text"
                  value={editModal.Mobile}
                  onChange={(e) => setEditModal((m) => ({ ...m, Mobile: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Pipeline Stage</label>
                <select
                  value={editModal.PipelineStage}
                  onChange={(e) => setEditModal((m) => ({ ...m, PipelineStage: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {PIPELINE_STAGES.map((s) => (
                    <option key={s} value={s}>{stageLabel(s)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Overall Status</label>
                <select
                  value={editModal.OverallStatus}
                  onChange={(e) => setEditModal((m) => ({ ...m, OverallStatus: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {OVERALL_STATUSES.map((s) => (
                    <option key={s} value={s}>{stageLabel(s)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Bank Partner</label>
                <select
                  value={editModal.BankID || ''}
                  onChange={(e) => setEditModal((m) => ({ ...m, BankID: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Not Assigned</option>
                  {banks.map((b) => (
                    <option key={b.BankID} value={b.BankID}>{b.BankName} — {b.ProjectName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Counsellor</label>
                <select
                  value={editModal.CounselledBy || ''}
                  onChange={(e) => setEditModal((m) => ({ ...m, CounselledBy: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {counsellors.map((c) => (
                    <option key={c.EmployeeID} value={c.EmployeeID}>{c.Name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
