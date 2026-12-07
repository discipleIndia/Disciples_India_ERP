import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Filter,
  List,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { zodResolver } from '../utils/zodResolver';
import { DEGREE_OPTIONS, ENQUIRY_SOURCES, OVERALL_STATUSES, ROLES } from '../utils/constants';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { candidateService } from '../services/candidateService';
import {
  createIdempotencyKey,
  formatDate,
  toLocalDateString,
  sanitizeDigits,
} from '../utils/helpers';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { DataTable } from '../components/tables/DataTable';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { appConfig } from '../config/appConfig';
import { BrandFooter } from '../components/layout/BrandFooter';
import { QuickAddProgramModal } from '../components/modals/QuickAddProgramModal';

const isValidIndianMobile = (val) => {
  if (!/^[6-9]\d{9}$/.test(val)) return false;
  if (/^(\d)\1{9}$/.test(val)) return false;
  return true;
};

const isValidDob = (val) => {
  if (!/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(val)) return false;
  const dob = new Date(val);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 16 && age <= 60;
};

const enquirySchema = z
  .object({
    EnquiryDate: z.string().regex(/^(19|20)\d{2}-\d{2}-\d{2}$/, 'Enter a valid enquiry date'),
    EnquiryTime: z.string().min(1, 'Enquiry time is required'),
    ProgramCode: z.string().min(1, 'Please select a program'),
    Name: z
      .string()
      .trim()
      .min(2, 'Enter candidate full name (at least 2 letters)')
      .regex(/^[a-zA-Z\s.'-]+$/, 'Name should contain only letters and spaces'),
    AadhaarNo: z
      .string()
      .optional()
      .refine((v) => !v || /^\d{12}$/.test(v), 'Enter full 12-digit Aadhaar number'),
    PANNumber: z
      .string()
      .optional()
      .refine((v) => !v || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v.toUpperCase()), 'Enter valid 10-character PAN (e.g. ABCDE1234F)'),
    Email: z.string().trim().email('Enter a valid email address (e.g. name@gmail.com)'),
    Mobile: z
      .string()
      .refine(isValidIndianMobile, 'Enter a valid 10-digit mobile number starting with 6–9'),
    WhatsAppNo: z
      .string()
      .refine(isValidIndianMobile, 'Enter a valid 10-digit WhatsApp number starting with 6–9'),
    Gender: z.string().min(1, 'Gender is required'),
    DOB: z
      .string()
      .refine(isValidDob, 'Enter a valid Date of Birth (4-digit year, age 16–60)'),
    College: z.string().trim().min(2, 'College / University name is required'),
    Qualification: z.string().min(1, 'Please select a degree / qualification'),
    OtherQualification: z.string().optional(),
    FatherName: z.string().optional(),
    FatherPhone: z
      .string()
      .optional()
      .refine((v) => !v || isValidIndianMobile(v), 'Father phone must be a valid 10-digit mobile (6–9)'),
    MotherName: z.string().optional(),
    MotherPhone: z
      .string()
      .optional()
      .refine((v) => !v || isValidIndianMobile(v), 'Mother phone must be a valid 10-digit mobile (6–9)'),
    Address: z.string().trim().min(5, 'Present address must be at least 5 characters'),
    Source: z.string().min(1, 'Please select how candidate heard about us'),
    CounselledBy: z.string().optional(),
    ProgramSuggested: z.string().optional(),
    PreferredBatch: z.string().optional(),
    Timings: z.string().optional(),
    Remarks: z.string().optional(),
  })
  .refine(
    (data) => data.Qualification !== 'Other' || (data.OtherQualification && data.OtherQualification.trim().length >= 2),
    {
      message: 'Please specify the degree / qualification',
      path: ['OtherQualification'],
    }
  );

export function EnquiriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { programs, activePrograms, employees, counsellors, refresh } = useMasterData();
  const { user, can } = useAuth();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(searchParams.get('mode') === 'new' ? 'form' : 'list');
  const [enquiries, setEnquiries] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState(null);
  const [listFilters, setListFilters] = useState({
    search: '',
    programCode: '',
    overallStatus: '',
    source: '',
    qualification: '',
    enquiryDate: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [createdCandidate, setCreatedCandidate] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [addProgramOpen, setAddProgramOpen] = useState(false);
  const idempotencyRef = useRef(createIdempotencyKey('ENQ'));

  useEffect(() => {
    if (searchParams.get('mode') === 'new') {
      setViewMode('form');
    }
  }, [searchParams]);

  const loadEnquiries = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const res = await candidateService.list({
        search: listFilters.search,
        programCode: listFilters.programCode,
        overallStatus: listFilters.overallStatus,
        qualification: listFilters.qualification,
        enquiryDate: listFilters.enquiryDate,
        page: 1,
        pageSize: 200,
      });
      let items = res.items || [];
      if (listFilters.source) {
        items = items.filter((c) => c.Source === listFilters.source);
      }
      setEnquiries(items);
    } catch (err) {
      setListError(err.message || 'Failed to load enquiries');
    } finally {
      setLoadingList(false);
    }
  }, [listFilters]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const empMap = useMemo(() => {
    const m = {};
    employees.forEach((e) => { m[e.EmployeeID] = e.Name; });
    return m;
  }, [employees]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await candidateService.remove(deleteTarget.CandidateID, 'Deleted from Enquiries');
      toast.success(`Deleted ${deleteTarget.CandidateID}`);
      setDeleteTarget(null);
      loadEnquiries();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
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
        accessorKey: 'EnquiryDate',
        header: 'Enquiry Date',
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="font-medium">{formatDate(row.original.EnquiryDate)}</div>
            <div className="text-[11px] text-slate-500">{row.original.EnquiryTime || ''}</div>
          </div>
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
            <div className="font-medium">{row.original.Mobile}</div>
            {row.original.WhatsAppNo && row.original.WhatsAppNo !== row.original.Mobile && (
              <div className="text-[11px] text-emerald-700">WA: {row.original.WhatsAppNo}</div>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'ProgramCode',
        header: 'Program Interested',
        cell: ({ row }) => {
          const p = programs.find((x) => x.ProgramCode === row.original.ProgramCode);
          return <span className="text-xs font-medium">{p?.Name || row.original.ProgramInterested || row.original.ProgramCode || '—'}</span>;
        },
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
      { accessorKey: 'Source', header: 'Source' },
      {
        accessorKey: 'CounselledBy',
        header: 'Counsellor',
        cell: ({ row }) => <span className="text-xs">{empMap[row.original.CounselledBy] || row.original.CounselledBy || '—'}</span>,
      },
      {
        accessorKey: 'PipelineStage',
        header: 'Stage',
        cell: ({ row }) => <StatusBadge value={row.original.PipelineStage} />,
      },
      {
        accessorKey: 'OverallStatus',
        header: 'Status',
        cell: ({ row }) => <StatusBadge value={row.original.OverallStatus} />,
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
                  title="Delete Enquiry (Super Admin Only)"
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
    [programs, empMap, navigate, can]
  );

  const now = new Date();
  const maxDobDate = toLocalDateString(new Date(now.getFullYear() - 16, now.getMonth(), now.getDate()));

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(enquirySchema),
    mode: 'onBlur',
    defaultValues: {
      EnquiryDate: toLocalDateString(now),
      EnquiryTime: now.toTimeString().slice(0, 5),
      Gender: 'Male',
      Qualification: 'B.Com',
      OtherQualification: '',
      Source: 'Online',
    },
  });

  const [sameAsMobile, setSameAsMobile] = useState(true);
  const selectedQual = watch('Qualification');
  const currentMobile = watch('Mobile');

  useEffect(() => {
    if (sameAsMobile) {
      setValue('WhatsAppNo', currentMobile || '', { shouldValidate: String(currentMobile || '').length >= 10 });
    }
  }, [sameAsMobile, currentMobile, setValue]);

  const panOnly = (fieldName) => ({
    onChange: (e) =>
      setValue(fieldName, e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10), {
        shouldValidate: true,
      }),
  });
  const canOverrideDuplicate = [ROLES.SUPER_ADMIN, ROLES.ADMIN_HR].includes(user?.role);

  const submitEnquiry = async (values, overrideDuplicate = false) => {
    setSubmitting(true);
    try {
      if (!overrideDuplicate) {
        const dup = await candidateService.checkDuplicate({
          Mobile: values.Mobile,
          Email: values.Email,
        });
        if (dup.hasDuplicate) {
          setDuplicateWarning({ matches: dup.matches, pendingValues: values });
          toast.error('Potential duplicate candidate detected by mobile or email.');
          setSubmitting(false);
          return;
        }
      }

      const finalQualification =
        values.Qualification === 'Other' ? values.OtherQualification.trim() : values.Qualification;
      const selectedProg = activePrograms.find((p) => p.ProgramCode === values.ProgramCode);

      const created = await candidateService.create(
        {
          ...values,
          Qualification: finalQualification,
          ProgramInterested: selectedProg?.Name || values.ProgramCode,
          ProgramEnquired: selectedProg?.Name || values.ProgramCode,
          ProgramSuggested: values.ProgramSuggested || values.ProgramCode,
          overrideDuplicate,
        },
        idempotencyRef.current
      );

      setDuplicateWarning(null);
      setCreatedCandidate(created);
      idempotencyRef.current = createIdempotencyKey('ENQ');
      toast.success(`Candidate registered with ID ${created.CandidateID}`);
      loadEnquiries();
    } catch (err) {
      toast.error(err.message || 'Failed to save enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  const digitsOnly = (fieldName, maxLen) => ({
    onChange: (e) => {
      const clean = sanitizeDigits(e.target.value, maxLen);
      setValue(fieldName, clean, { shouldValidate: true });
    },
  });

  if (createdCandidate) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-emerald-950">Enquiry Registered Successfully</h2>
              <p className="text-xs text-emerald-800">
                Unique Candidate ID: <strong className="font-mono">{createdCandidate.CandidateID}</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Printer className="h-4 w-4" />
              Print Enquiry Form
            </button>
            <button
              type="button"
              onClick={() => navigate(`/candidates/${createdCandidate.CandidateID}`)}
              className="rounded-lg bg-navy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Open Candidate Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedCandidate(null);
                setViewMode('list');
              }}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              View All Enquiries
            </button>
            <button
              type="button"
              onClick={() => setCreatedCandidate(null)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Register Another
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col items-center border-b border-slate-200 p-6 text-center">
            <div className="flex items-center justify-center gap-5">
              <img src={appConfig.LOGO} alt={appConfig.ORGANIZATION_NAME} className="h-20 w-20 object-contain" />
              <div>
                <h1 className="text-xl font-extrabold text-[#082147]">{appConfig.ORGANIZATION_NAME}</h1>
                <p className="text-xs font-medium text-slate-600">{appConfig.ORGANIZATION_SUBTITLE}</p>
                <p className="mt-1 text-xs font-semibold tracking-wide text-slate-700 uppercase">Candidate Enquiry Form</p>
              </div>
              <img src={appConfig.LOGO_EMBLEM} alt="Disciples India" className="h-16 w-16 rounded-xl object-contain" />
            </div>
            <div className="mt-3 inline-block rounded-md bg-navy-50 px-3 py-1 font-mono text-xs font-bold text-navy-800">
              Candidate ID: {createdCandidate.CandidateID}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 p-8 text-xs">
            <div><span className="text-slate-500">Enquiry Date/Time:</span> <strong>{createdCandidate.EnquiryDate} {createdCandidate.EnquiryTime}</strong></div>
            <div><span className="text-slate-500">Program Interested:</span> <strong>{createdCandidate.ProgramInterested} ({createdCandidate.ProgramCode})</strong></div>
            <div><span className="text-slate-500">Candidate Name:</span> <strong>{createdCandidate.Name}</strong></div>
            <div><span className="text-slate-500">Mobile / WhatsApp:</span> <strong>{createdCandidate.Mobile} / {createdCandidate.WhatsAppNo || createdCandidate.Mobile}</strong></div>
            <div><span className="text-slate-500">Email:</span> <strong>{createdCandidate.Email}</strong></div>
            <div><span className="text-slate-500">Gender / DOB:</span> <strong>{createdCandidate.Gender} / {createdCandidate.DOB}</strong></div>
            <div><span className="text-slate-500">Aadhaar No:</span> <strong>{createdCandidate.AadhaarNo || createdCandidate.AadhaarLast4 || 'Not provided'}</strong></div>
            <div><span className="text-slate-500">College:</span> <strong>{createdCandidate.College}</strong></div>
            <div><span className="text-slate-500">Highest Qualification:</span> <strong>{createdCandidate.Qualification}</strong></div>
            <div><span className="text-slate-500">Father:</span> <strong>{createdCandidate.FatherName || '—'} ({createdCandidate.FatherPhone || '—'})</strong></div>
            <div><span className="text-slate-500">Mother:</span> <strong>{createdCandidate.MotherName || '—'} ({createdCandidate.MotherPhone || '—'})</strong></div>
            <div className="col-span-2"><span className="text-slate-500">Present Address:</span> <strong>{createdCandidate.Address}</strong></div>
            <div><span className="text-slate-500">Source:</span> <strong>{createdCandidate.Source}</strong></div>
            <div><span className="text-slate-500">Preferred Batch / Timings:</span> <strong>{createdCandidate.PreferredBatch || '—'} / {createdCandidate.Timings || '—'}</strong></div>
            <div className="col-span-2"><span className="text-slate-500">Office Remarks:</span> <strong>{createdCandidate.Remarks || '—'}</strong></div>
          </div>
          <BrandFooter compact />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Enquiries"
        subtitle="View all registered enquiries (including Rejected) or register a new candidate enquiry"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setSearchParams({});
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                viewMode === 'list'
                  ? 'bg-navy-700 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              All Enquiries ({enquiries.length})
            </button>
            {can('enquiries', 'C') && (
              <button
                type="button"
                onClick={() => {
                  setViewMode('form');
                  setSearchParams({ mode: 'new' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  viewMode === 'form'
                    ? 'bg-accent-500 text-white'
                    : 'bg-accent-500 text-white hover:bg-accent-600'
                }`}
              >
                <Plus className="h-4 w-4" />
                Register New Enquiry
              </button>
            )}
          </div>
        }
      />

      {viewMode === 'list' ? (
        <div className="space-y-5">
          <Card>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Filter className="h-3.5 w-3.5 text-navy-600" />
              Enquiry Filters
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="ID, Name, Mobile, Email..."
                  value={listFilters.search}
                  onChange={(e) => setListFilters((f) => ({ ...f, search: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 py-1.5 pr-2.5 pl-8 text-xs focus:border-navy-500 focus:outline-none"
                />
              </div>
              <select
                value={listFilters.programCode}
                onChange={(e) => setListFilters((f) => ({ ...f, programCode: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
              >
                <option value="">All Programs</option>
                {programs.map((p) => (
                  <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>
                ))}
              </select>
              <select
                value={listFilters.overallStatus}
                onChange={(e) => setListFilters((f) => ({ ...f, overallStatus: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
              >
                <option value="">All Statuses (incl. Rejected)</option>
                {OVERALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={listFilters.qualification}
                onChange={(e) => setListFilters((f) => ({ ...f, qualification: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
              >
                <option value="">All Degrees</option>
                {DEGREE_OPTIONS.filter((d) => d !== 'Other').map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={listFilters.source}
                onChange={(e) => setListFilters((f) => ({ ...f, source: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
              >
                <option value="">All Sources</option>
                {ENQUIRY_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="date"
                value={listFilters.enquiryDate}
                onChange={(e) => setListFilters((f) => ({ ...f, enquiryDate: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none"
              />
            </div>
          </Card>

          {loadingList ? (
            <SkeletonRows rows={6} />
          ) : listError ? (
            <ErrorState message={listError} onRetry={loadEnquiries} />
          ) : (
            <DataTable
              data={enquiries}
              columns={columns}
              hideSearch
              initialPageSize={15}
              emptyTitle="No enquiries found"
              emptyDescription="No enquiries match your filters, or register a new enquiry."
            />
          )}

          <ConfirmModal
            open={Boolean(deleteTarget)}
            title="Delete Enquiry Record"
            message={`Are you sure you want to delete ${deleteTarget?.Name} (${deleteTarget?.CandidateID})?`}
            confirmLabel="Delete"
            loading={deleting}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-6">
          {duplicateWarning && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="flex-1 text-xs text-amber-900">
                  <h3 className="font-bold">Duplicate Candidate Warning</h3>
                  <p className="mt-1">A candidate with the same mobile number or email already exists:</p>
                  <ul className="mt-2 list-disc pl-5">
                    {duplicateWarning.matches.map((m) => (
                      <li key={m.CandidateID}>
                        <strong>{m.CandidateID}</strong> — {m.Name} ({m.Mobile} / {m.Email}) [Matched by {m.matchedBy}]
                        <button
                          type="button"
                          onClick={() => navigate(`/candidates/${m.CandidateID}`)}
                          className="ml-2 font-semibold text-navy-700 underline"
                        >
                          Open Profile
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setDuplicateWarning(null)}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100"
                    >
                      Edit Details
                    </button>
                    {canOverrideDuplicate && (
                      <button
                        type="button"
                        onClick={() => submitEnquiry(duplicateWarning.pendingValues, true)}
                        className="rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
                      >
                        Authorized Override &amp; Save Anyway
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit((vals) => submitEnquiry(vals, false))} className="space-y-6">
            <Card title="1. Enquiry & Program" subtitle="Auto-filled date/time — select the program the candidate is inquiring about">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Enquiry Date *" error={errors.EnquiryDate?.message}>
                  <input type="date" max="2099-12-31" {...register('EnquiryDate')} className={inputCls(errors.EnquiryDate)} />
                </Field>
                <Field label="Enquiry Time *" error={errors.EnquiryTime?.message}>
                  <input type="time" {...register('EnquiryTime')} className={inputCls(errors.EnquiryTime)} />
                </Field>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">Program Interested *</label>
                    {can('programs', 'C') && (
                      <button
                        type="button"
                        onClick={() => setAddProgramOpen(true)}
                        className="text-[11px] font-semibold text-navy-700 hover:underline"
                      >
                        + Add Program
                      </button>
                    )}
                  </div>
                  <select {...register('ProgramCode')} className={inputCls(errors.ProgramCode)}>
                    <option value="">Select Program...</option>
                    {activePrograms.map((p) => (
                      <option key={p.ProgramCode} value={p.ProgramCode}>
                        {p.Name}
                      </option>
                    ))}
                  </select>
                  {errors.ProgramCode?.message && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.ProgramCode.message}</p>
                  )}
                </div>
                <Field label="Program Code">
                  <input type="text" readOnly value={watch('ProgramCode') || '—'} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-navy-800" />
                </Field>
              </div>
            </Card>

            <Card title="2. Candidate Details & Education" subtitle="Fields marked * are required; Aadhaar & parent details are optional">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Candidate Name (as per SSLC) *" error={errors.Name?.message}>
                  <input type="text" placeholder="e.g. Aarav Sharma" {...register('Name')} className={inputCls(errors.Name)} />
                </Field>
                <Field label="Mobile (10 digits, 6–9) *" error={errors.Mobile?.message}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="9876543210"
                    {...register('Mobile', digitsOnly('Mobile', 10))}
                    className={inputCls(errors.Mobile)}
                  />
                </Field>
                <Field label="Email Address *" error={errors.Email?.message}>
                  <input type="email" placeholder="name@example.com" {...register('Email')} className={inputCls(errors.Email)} />
                </Field>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">WhatsApp No *</label>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-navy-700">
                      <input type="checkbox" checked={sameAsMobile} onChange={(e) => setSameAsMobile(e.target.checked)} />
                      Same as Mobile
                    </label>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    readOnly={sameAsMobile}
                    placeholder="9876543210"
                    {...register('WhatsAppNo', digitsOnly('WhatsAppNo', 10))}
                    className={`${inputCls(errors.WhatsAppNo)} ${sameAsMobile ? 'bg-slate-50 text-slate-600' : ''}`}
                  />
                  {errors.WhatsAppNo?.message && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.WhatsAppNo.message}</p>}
                </div>
                <Field label="Gender *" error={errors.Gender?.message}>
                  <select {...register('Gender')} className={inputCls(errors.Gender)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
                <Field label="Date of Birth (Age 16–60) *" error={errors.DOB?.message}>
                  <input
                    type="date"
                    min="1965-01-01"
                    max={maxDobDate}
                    {...register('DOB')}
                    className={inputCls(errors.DOB)}
                  />
                </Field>
                <Field label="Highest Qualification *" error={errors.Qualification?.message}>
                  <select {...register('Qualification')} className={inputCls(errors.Qualification)}>
                    {DEGREE_OPTIONS.map((deg) => (
                      <option key={deg} value={deg}>{deg}</option>
                    ))}
                  </select>
                </Field>

                {selectedQual === 'Other' && (
                  <Field label="Specify Highest Qualification *" error={errors.OtherQualification?.message}>
                    <input
                      type="text"
                      placeholder="Enter degree name"
                      {...register('OtherQualification')}
                      className={inputCls(errors.OtherQualification)}
                    />
                  </Field>
                )}

                <Field label="College / University *" error={errors.College?.message}>
                  <input type="text" placeholder="e.g. Christ University" {...register('College')} className={inputCls(errors.College)} />
                </Field>
                <Field label="How did you hear about us? *" error={errors.Source?.message}>
                  <select {...register('Source')} className={inputCls(errors.Source)}>
                    {ENQUIRY_SOURCES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Aadhaar No (Optional, 12 digits)" error={errors.AadhaarNo?.message}>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="12-digit Aadhaar number"
                    {...register('AadhaarNo', digitsOnly('AadhaarNo', 12))}
                    className={inputCls(errors.AadhaarNo)}
                  />
                </Field>
                
                <Field label="Father Name (Optional)" error={errors.FatherName?.message}>
                  <input type="text" placeholder="Optional" {...register('FatherName')} className={inputCls(errors.FatherName)} />
                </Field>
                <Field label="Father Phone (Optional)" error={errors.FatherPhone?.message}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="10 digits"
                    {...register('FatherPhone', digitsOnly('FatherPhone', 10))}
                    className={inputCls(errors.FatherPhone)}
                  />
                </Field>
                <Field label="Mother Name (Optional)" error={errors.MotherName?.message}>
                  <input type="text" placeholder="Optional" {...register('MotherName')} className={inputCls(errors.MotherName)} />
                </Field>
                <Field label="Mother Phone (Optional)" error={errors.MotherPhone?.message}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="10 digits"
                    {...register('MotherPhone', digitsOnly('MotherPhone', 10))}
                    className={inputCls(errors.MotherPhone)}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Present Address *" error={errors.Address?.message}>
                    <textarea rows={2} placeholder="House/Street, Area, City" {...register('Address')} className={inputCls(errors.Address)} />
                  </Field>
                </div>
              </div>
            </Card>

            <Card title="3. Office Use (Optional)">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Assign Counsellor" error={errors.CounselledBy?.message}>
                  <select {...register('CounselledBy')} className={inputCls(errors.CounselledBy)}>
                    <option value="">Assign later</option>
                    {counsellors.map((c) => (
                      <option key={c.EmployeeID} value={c.EmployeeID}>{c.Name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Program Suggested" error={errors.ProgramSuggested?.message}>
                  <select {...register('ProgramSuggested')} className={inputCls(errors.ProgramSuggested)}>
                    <option value="">Same as interested ({watch('ProgramCode') || '—'})</option>
                    {activePrograms.map((p) => (
                      <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Preferred Batch" error={errors.PreferredBatch?.message}>
                  <select {...register('PreferredBatch')} className={inputCls(errors.PreferredBatch)}>
                    <option value="">Any Batch</option>
                    <option value="Morning 9 AM">Morning 9 AM</option>
                    <option value="Afternoon 2 PM">Afternoon 2 PM</option>
                    <option value="Weekend Batch">Weekend Batch</option>
                  </select>
                </Field>
                <Field label="Timings" error={errors.Timings?.message}>
                  <input type="text" placeholder="e.g. 09:00 - 13:00" {...register('Timings')} className={inputCls(errors.Timings)} />
                </Field>
                <div className="sm:col-span-2 lg:col-span-4">
                  <Field label="Office Remarks" error={errors.Remarks?.message}>
                    <textarea rows={2} placeholder="Any initial notes from front-desk or counsellor" {...register('Remarks')} className={inputCls(errors.Remarks)} />
                  </Field>
                </div>
              </div>
            </Card>

            <div className="flex justify-end gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-navy-800 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Saving Enquiry...' : 'Register Candidate'}
              </button>
            </div>
          </form>

          <QuickAddProgramModal
            open={addProgramOpen}
            onClose={() => setAddProgramOpen(false)}
            onCreated={async (created) => {
              await refresh();
              setValue('ProgramCode', created.ProgramCode, { shouldValidate: true });
            }}
          />
        </div>
      )}
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function inputCls(err) {
  return `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
    err ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500' : 'border-slate-300 focus:border-navy-500'
  }`;
}
