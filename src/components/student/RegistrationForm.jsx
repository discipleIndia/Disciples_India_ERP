import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowRight, CalendarCheck, Mail, Phone, UserCheck, Utensils } from 'lucide-react';
import toast from 'react-hot-toast';
import { zodResolver } from '../../utils/zodResolver';
import { HIGHEST_QUALIFICATIONS } from '../../config/seedData';
import { sanitizeDigits } from '../../utils/helpers';
import { PhotoCapture } from './PhotoCapture';
import { SlotPicker } from './SlotBooking';
import { slotRangeLabel } from '../../utils/slots';
import { SearchableSelect, OTHER_VALUE } from './SearchableSelect';

const isValidIndianMobile = (val) => /^[6-9]\d{9}$/.test(val) && !/^(\d)\1{9}$/.test(val);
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

const TYPE_RULES = {
  mobile: { check: isValidIndianMobile, message: 'Enter a valid 10-digit mobile number starting with 6–9' },
  whatsapp: { check: isValidIndianMobile, message: 'Enter a valid 10-digit WhatsApp number starting with 6–9' },
  phoneOpt: { check: isValidIndianMobile, message: 'Enter a valid 10-digit phone number (starts with 6–9)' },
  phone: { check: isValidIndianMobile, message: 'Enter a valid 10-digit phone number (starts with 6–9)' },
  aadhaar: { check: (v) => /^\d{12}$/.test(v), message: 'Enter the full 12-digit Aadhaar number' },
  email: { check: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), message: 'Enter a valid email address' },
  dob: { check: isValidDob, message: 'Enter a valid Date of Birth (age 16–60)' },
  textarea: { check: (v) => v.trim().length >= 5, message: 'Please enter at least 5 characters' },
};

const DIGIT_TYPES = { mobile: 10, whatsapp: 10, phoneOpt: 10, phone: 10, aadhaar: 12 };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Day / Month / Year dropdowns: far quicker on a phone than scrolling a calendar back through the years. */
function DobPicker({ value, onChange, maxYear, className }) {
  const [y = '', m = '', d = ''] = String(value || '').split('-');
  const years = [];
  for (let yr = maxYear; yr >= 1965; yr--) years.push(yr);
  const daysIn = y && m ? new Date(Number(y), Number(m), 0).getDate() : 31;
  const update = (ny, nm, nd) => {
    if (!ny || !nm || !nd) {
      onChange(ny || nm || nd ? `${ny}-${nm}-${nd}` : '');
      return;
    }
    const day = Math.min(Number(nd), new Date(Number(ny), Number(nm), 0).getDate());
    onChange(`${ny}-${nm}-${String(day).padStart(2, '0')}`);
  };
  return (
    <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
      <select aria-label="Day" value={d} onChange={(e) => update(y, m, e.target.value)} className={className}>
        <option value="">Day</option>
        {Array.from({ length: daysIn }, (_, i) => String(i + 1).padStart(2, '0')).map((x) => (
          <option key={x} value={x}>{Number(x)}</option>
        ))}
      </select>
      <select aria-label="Month" value={m} onChange={(e) => update(y, e.target.value, d)} className={className}>
        <option value="">Month</option>
        {MONTHS.map((n, i) => (
          <option key={n} value={String(i + 1).padStart(2, '0')}>{n}</option>
        ))}
      </select>
      <select aria-label="Year" value={y} onChange={(e) => update(e.target.value, m, d)} className={className}>
        <option value="">Year</option>
        {years.map((yr) => (
          <option key={yr} value={yr}>{yr}</option>
        ))}
      </select>
    </div>
  );
}

export function buildStudentSchema(fields, programs, domainsForDashboard) {
  const shape = {};
  fields.forEach((f) => {
    if (!f.visible || f.type === 'photo') return;
    const label = f.label.replace(/\s*\(.*?\)\s*$/, '');
    const rule = TYPE_RULES[f.type];
    let check = rule?.check;
    let message = rule?.message;
    if (f.key === 'Name') {
      check = (v) => v.trim().length >= 2 && /^[a-zA-Z\s.'-]+$/.test(v.trim());
      message = 'Enter your full name (letters and spaces only)';
    }
    const req = Boolean(f.required);
    shape[f.key] = z
      .string()
      .optional()
      .superRefine((raw, ctx) => {
        const v = String(raw ?? '');
        if (!v.trim()) {
          if (req) ctx.addIssue({ code: 'custom', message: `${label} is required` });
          return;
        }
        if (check && !check(v)) ctx.addIssue({ code: 'custom', message: message || `${label} is invalid` });
      });
  });
  shape.ProgramOther = z.string().optional();
  shape.OtherQualification = z.string().optional();
  shape.OtherStream = z.string().optional();
  shape.OtherCollege = z.string().optional();
  shape.Domain = z.string().optional();
  shape.OtherDomain = z.string().optional();

  return z.object(shape).passthrough().superRefine((d, ctx) => {
    const add = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    const prog = programs.find((p) => p.ProgramCode === d.ProgramCode);
    if (prog && String(prog.IsOther) === 'true' && String(d.ProgramOther || '').trim().length < 2) add('ProgramOther', 'Please specify your course / domain');
    if (d.Qualification === 'Other' && String(d.OtherQualification || '').trim().length < 2) add('OtherQualification', 'Please specify your qualification');
    if (d.Stream === 'Other' && String(d.OtherStream || '').trim().length < 2) add('OtherStream', 'Please specify your stream / subject');
    if (d.College === OTHER_VALUE && String(d.OtherCollege || '').trim().length < 3) add('OtherCollege', 'Please type your college name');
    if (domainsForDashboard.length > 0) {
      if (!d.Domain) add('Domain', 'Please select your preferred domain');
      else if (d.Domain === 'Other' && String(d.OtherDomain || '').trim().length < 2) add('OtherDomain', 'Please specify your domain');
    }
  });
}

function inputCls(err) {
  return `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
    err ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500' : 'border-slate-300 bg-white focus:border-navy-500'
  }`;
}

function Field({ label, required, error, children, hint, full }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className="mb-1 block text-xs font-medium text-slate-700">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function RegistrationForm({
  config,
  programs,
  dashboards,
  colleges,
  streams,
  domains,
  loading,
  submitting,
  canAddProgram,
  onAddProgram,
  onSubmit,
  initialProgramCode,
}) {
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [sameAsMobile, setSameAsMobile] = useState(true);

  const activePrograms = useMemo(() => programs.filter((p) => String(p.Active).toLowerCase() !== 'false'), [programs]);
  const visibleFields = useMemo(() => config.fields.filter((f) => f.visible), [config]);
  const photoField = visibleFields.find((f) => f.type === 'photo');

  const schemaRef = useRef(null);
  const resolver = useCallback((values, context, options) => zodResolver(schemaRef.current)(values, context, options), []);

  const f = useForm({
    resolver,
    mode: 'onBlur',
    defaultValues: { Gender: 'Male', Source: 'Online', Qualification: '', Stream: '', College: '', ProgramCode: initialProgramCode || '' },
  });

  const [dashSel, setDashSel] = useState(() => programs.find((p) => p.ProgramCode === initialProgramCode)?.DashboardCode || '');
  const dashboardOptions = useMemo(
    () => dashboards.filter((d) => String(d.Active) !== 'false' && activePrograms.some((p) => p.DashboardCode === d.DashboardCode)),
    [dashboards, activePrograms]
  );
  const coursesForDash = useMemo(() => activePrograms.filter((p) => p.DashboardCode === dashSel), [activePrograms, dashSel]);
  const [slot, setSlot] = useState({ date: '', time: '' });
  const selectedProgramCode = f.watch('ProgramCode');
  const selectedProgram = useMemo(() => activePrograms.find((p) => p.ProgramCode === selectedProgramCode) || null, [activePrograms, selectedProgramCode]);
  const dashCode = selectedProgram?.DashboardCode || '';
  const dashboard = dashboards.find((d) => d.DashboardCode === dashCode);
  const domainsForDash = useMemo(() => domains.filter((d) => d.DashboardCode === dashCode), [domains, dashCode]);

  schemaRef.current = useMemo(() => buildStudentSchema(config.fields, activePrograms, domainsForDash), [config, activePrograms, domainsForDash]);

  const mobile = f.watch('Mobile');
  const qual = f.watch('Qualification');
  const stream = f.watch('Stream');
  const college = f.watch('College');
  const dobVal = f.watch('DOB');
  const domainVal = f.watch('Domain');

  useEffect(() => {
    if (sameAsMobile) f.setValue('WhatsAppNo', mobile || '', { shouldValidate: String(mobile || '').length >= 10 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sameAsMobile, mobile]);

  // Counsellors of the chosen course: one -> picked automatically; several -> the candidate chooses one
  const counsellorList = useMemo(() => {
    if (!selectedProgram) return [];
    if (selectedProgram.Counsellors && selectedProgram.Counsellors.length) return selectedProgram.Counsellors;
    return selectedProgram.CounsellorName
      ? [{ EmployeeID: selectedProgram.CounsellorID || '', Name: selectedProgram.CounsellorName, Phone: selectedProgram.CounsellorPhone, Email: selectedProgram.CounsellorEmail }]
      : [];
  }, [selectedProgram]);
  const [counsellorId, setCounsellorId] = useState('');
  useEffect(() => {
    setCounsellorId(counsellorList.length === 1 ? counsellorList[0].EmployeeID || '' : '');
  }, [counsellorList]);
  const chosenCounsellor = counsellorList.find((c) => c.EmployeeID === counsellorId) || null;

  useEffect(() => {
    setSlot({ date: '', time: '' });
  }, [selectedProgramCode, counsellorId]);

  // Reset domain choices when the dashboard changes
  useEffect(() => {
    f.setValue('Domain', '');
    f.setValue('OtherDomain', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashCode]);

  const errs = f.formState.errors;
  const now = new Date();

  const grouped = useMemo(() => {
    const byDash = {};
    activePrograms.forEach((p) => {
      const key = p.DashboardCode || 'OTHER';
      (byDash[key] = byDash[key] || []).push(p);
    });
    return dashboards
      .filter((d) => byDash[d.DashboardCode])
      .map((d) => ({ dash: d, items: byDash[d.DashboardCode] }))
      .concat(byDash.OTHER ? [{ dash: { DashboardCode: 'OTHER', DashboardName: 'Other programs' }, items: byDash.OTHER }] : []);
  }, [activePrograms, dashboards]);

  const submit = f.handleSubmit(
    async (values) => {
      if (photoField?.required && !photoFile) {
        setPhotoError('A photo is required. Take a photo or choose one from your device.');
        toast.error('Please add your photo.');
        document.getElementById('photo-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (counsellorList.length > 1 && !counsellorId) {
        toast.error('Please select your counsellor.');
        document.getElementById('counsellor-select')?.focus();
        return;
      }
      if (!slot.time) {
        toast.error('Please choose your counselling date and time slot.');
        document.getElementById('slot-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      setPhotoError('');
      await onSubmit(values, photoFile, { selectedProgram, dashboard, slot, counsellorId });
    },
    (invalid) => {
      toast.error('Please correct the highlighted fields.');
      if (photoField?.required && !photoFile) setPhotoError('A photo is required. Take a photo or choose one from your device.');
      const first = Object.keys(invalid)[0];
      if (first) {
        try {
          f.setFocus(first);
        } catch {
          // not focusable
        }
      }
    }
  );

  const renderControl = (fld) => {
    const err = errs[fld.key];
    const digitMax = DIGIT_TYPES[fld.type];
    const common = { className: inputCls(err) };

    switch (fld.type) {
      case 'select':
      case 'customSelect':
        return (
          <select {...f.register(fld.key)} {...common}>
            <option value="">Select…</option>
            {(fld.options || []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        );
      case 'qualification':
        return (
          <>
            <select {...f.register(fld.key)} {...common}>
              <option value="">Select highest qualification…</option>
              {HIGHEST_QUALIFICATIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            {qual === 'Other' && (
              <input type="text" placeholder="Specify your qualification" {...f.register('OtherQualification')} className={`${inputCls(errs.OtherQualification)} mt-2`} />
            )}
            {errs.OtherQualification?.message && <p className="mt-1 text-[11px] font-medium text-rose-600">{errs.OtherQualification.message}</p>}
          </>
        );
      case 'stream':
        return (
          <>
            <select {...f.register(fld.key)} {...common}>
              <option value="">Select stream / subject…</option>
              {streams.filter((s) => s !== 'Other').map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
              <option value="Other">Other</option>
            </select>
            {stream === 'Other' && (
              <input type="text" placeholder="Specify your stream / subject" {...f.register('OtherStream')} className={`${inputCls(errs.OtherStream)} mt-2`} />
            )}
            {errs.OtherStream?.message && <p className="mt-1 text-[11px] font-medium text-rose-600">{errs.OtherStream.message}</p>}
          </>
        );
      case 'college':
        return (
          <>
            <SearchableSelect
              id="field-College"
              value={college}
              options={colleges}
              hasError={Boolean(err)}
              placeholder="Type to search your college…"
              onChange={(v) => f.setValue(fld.key, v, { shouldValidate: true })}
            />
            {college === OTHER_VALUE && (
              <input type="text" placeholder="Type your college / university name" {...f.register('OtherCollege')} className={`${inputCls(errs.OtherCollege)} mt-2`} />
            )}
            {errs.OtherCollege?.message && <p className="mt-1 text-[11px] font-medium text-rose-600">{errs.OtherCollege.message}</p>}
          </>
        );
      case 'textarea':
        return <textarea rows={2} {...f.register(fld.key)} {...common} />;
      case 'dob':
        return (
          <DobPicker
            value={dobVal}
            maxYear={now.getFullYear() - 16}
            onChange={(v) => f.setValue(fld.key, v, { shouldValidate: true, shouldDirty: true })}
            className={common.className}
          />
        );
      case 'date':
        return <input type="date" {...f.register(fld.key)} {...common} />;
      case 'number':
        return <input type="number" inputMode="decimal" {...f.register(fld.key)} {...common} />;
      case 'email':
        return <input type="email" autoComplete="email" placeholder="you@gmail.com" {...f.register(fld.key)} {...common} />;
      case 'whatsapp':
        return (
          <input
            type="tel"
            inputMode="numeric"
            readOnly={sameAsMobile}
            placeholder="9876543210"
            {...f.register(fld.key, { onChange: (e) => f.setValue(fld.key, sanitizeDigits(e.target.value, 10), { shouldValidate: true }) })}
            className={`${inputCls(err)} ${sameAsMobile ? 'bg-slate-50 text-slate-600' : ''}`}
          />
        );
      case 'mobile':
      case 'phoneOpt':
      case 'phone':
      case 'aadhaar':
        return (
          <input
            type="tel"
            inputMode="numeric"
            placeholder={fld.type === 'aadhaar' ? '12-digit Aadhaar number' : '9876543210'}
            {...f.register(fld.key, { onChange: (e) => f.setValue(fld.key, sanitizeDigits(e.target.value, digitMax), { shouldValidate: true }) })}
            {...common}
          />
        );
      default:
        return <input type="text" {...f.register(fld.key)} {...common} />;
    }
  };

  const ro = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 placeholder:font-normal placeholder:text-slate-400';

  const renderProgramBlock = (fld) => (
    <React.Fragment key={fld.key}>
      <div className="sm:col-span-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Program Interested<span className="text-rose-600"> *</span>
            </label>
            <select
              value={dashSel}
              disabled={loading}
              onChange={(e) => {
                setDashSel(e.target.value);
                f.setValue('ProgramCode', '', { shouldValidate: false });
              }}
              className={inputCls(errs.ProgramCode && !dashSel)}
            >
              <option value="">{loading ? 'Loading…' : 'Select program…'}</option>
              {dashboardOptions.map((d) => (
                <option key={d.DashboardCode} value={d.DashboardCode}>
                  {d.DashboardName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                {fld.label && fld.label !== 'Program Interested' ? fld.label : 'Course Interested'}
                {fld.required && <span className="text-rose-600"> *</span>}
              </label>
              {canAddProgram && (
                <button type="button" onClick={onAddProgram} className="text-[11px] font-semibold text-navy-700 hover:underline">
                  + Add Course
                </button>
              )}
            </div>
            <select {...f.register('ProgramCode')} disabled={loading || !dashSel} className={inputCls(errs.ProgramCode)}>
              <option value="">{dashSel ? 'Select course…' : 'Select a program first'}</option>
              {coursesForDash.map((p) => (
                <option key={p.ProgramCode} value={p.ProgramCode}>
                  {p.Name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {errs.ProgramCode?.message && <p className="mt-1 text-[11px] font-medium text-rose-600">{dashSel ? errs.ProgramCode.message : 'Please select a program and a course'}</p>}

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Course ID <span className="font-normal text-slate-400">(auto)</span></label>
            <input readOnly tabIndex={-1} value={selectedProgram?.ProgramCode || ''} placeholder="Select a course first" className={`${ro} font-mono font-bold text-navy-800`} />
          </div>
          <div>
            <label htmlFor="counsellor-select" className="mb-1 block text-xs font-medium text-slate-700">
              Counsellor {counsellorList.length > 1 ? <span className="text-rose-600">*</span> : <span className="font-normal text-slate-400">(auto)</span>}
            </label>
            {counsellorList.length > 1 ? (
              <select id="counsellor-select" value={counsellorId} onChange={(e) => setCounsellorId(e.target.value)} className={inputCls(null)}>
                <option value="">Select your counsellor…</option>
                {counsellorList.map((c) => (
                  <option key={c.EmployeeID} value={c.EmployeeID}>{c.Name}</option>
                ))}
              </select>
            ) : (
              <div className="relative">
                <UserCheck className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${selectedProgram ? 'text-emerald-600' : 'text-slate-300'}`} />
                <input readOnly tabIndex={-1} value={selectedProgram ? (counsellorList[0]?.Name || 'Will be assigned by admin') : ''} placeholder="Select a course first" className={`${ro} pl-9`} />
              </div>
            )}
          </div>
        </div>
        {(chosenCounsellor || (counsellorList.length === 1 && counsellorList[0])) && (() => {
          const c = chosenCounsellor || counsellorList[0];
          return (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <span className="font-semibold">Your counsellor: {c.Name}</span>
              {c.Phone && (
                <a href={`tel:${c.Phone}`} className="inline-flex items-center gap-1 font-semibold hover:underline">
                  <Phone className="h-3.5 w-3.5" /> {c.Phone}
                </a>
              )}
              {c.Email && (
                <a href={`mailto:${c.Email}`} className="inline-flex items-center gap-1 font-semibold hover:underline">
                  <Mail className="h-3.5 w-3.5" /> {c.Email}
                </a>
              )}
            </div>
          );
        })()}
      </div>

      {selectedProgram && String(selectedProgram.IsOther) === 'true' && (
        <Field label="Specify your course / domain" required error={errs.ProgramOther?.message} full>
          <input type="text" placeholder="Type the course or domain you are interested in" {...f.register('ProgramOther')} className={inputCls(errs.ProgramOther)} />
        </Field>
      )}

      {domainsForDash.length > 0 && (
        <Field label="Preferred Domain" required error={errs.Domain?.message || errs.OtherDomain?.message} full>
          <select {...f.register('Domain')} className={inputCls(errs.Domain)}>
            <option value="">Select domain…</option>
            {domainsForDash.map((d) => (
              <option key={d.Value} value={d.Value}>
                {d.Value}
              </option>
            ))}
          </select>
          {domainVal === 'Other' && (
            <input type="text" placeholder="Type your domain" {...f.register('OtherDomain')} className={`${inputCls(errs.OtherDomain)} mt-2`} />
          )}
        </Field>
      )}
    </React.Fragment>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-xl font-bold text-navy-900">Candidate Registration &amp; Enquiry Form</h1>
        <p className="mt-1 text-xs text-slate-600">
          Select your program, fill in your details and take the free Employability Test. Enquiry date: {now.toLocaleDateString('en-IN')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {visibleFields.filter((x) => x.type === 'program').map((fld) => renderProgramBlock(fld))}
        {visibleFields.map((fld) => {
          if (fld.type === 'photo' || fld.type === 'program') return null; // program first, photo last

          const isFull = fld.width === 'full' || fld.type === 'textarea';
          const err = errs[fld.key]?.message;
          if (fld.type === 'whatsapp') {
            return (
              <div key={fld.key} className={isFull ? 'sm:col-span-2' : ''}>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">
                    {fld.label}
                    {fld.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-navy-700">
                    <input type="checkbox" checked={sameAsMobile} onChange={(e) => setSameAsMobile(e.target.checked)} />
                    Same as Mobile
                  </label>
                </div>
                {renderControl(fld)}
                {err && <p className="mt-1 text-[11px] font-medium text-rose-600">{err}</p>}
              </div>
            );
          }
          const showErrInline = !['qualification', 'stream', 'college'].includes(fld.type);
          return (
            <Field key={fld.key} label={fld.label} required={fld.required} error={showErrInline ? err : errs[fld.key]?.message} full={isFull}>
              {renderControl(fld)}
            </Field>
          );
        })}

        {photoField && (
          <div id="photo-section" className="sm:col-span-2">
            <label className="mb-2 block text-xs font-medium text-slate-700">
              {photoField.label}
              {photoField.required && <span className="text-rose-600"> *</span>}
            </label>
            <PhotoCapture
              file={photoFile}
              error={photoError}
              onChange={(file) => {
                setPhotoFile(file);
                if (file) setPhotoError('');
              }}
            />
            {photoError && <p className="mt-2 text-[11px] font-medium text-rose-600">{photoError}</p>}
          </div>
        )}
      </div>

      <div id="slot-section" className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-accent-500" />
          <h3 className="text-sm font-bold text-navy-900">
            Book your counselling slot<span className="text-rose-600"> *</span>
          </h3>
        </div>
        <p className="mt-1 text-[11px] text-slate-600">
          One-hour slots, <strong>10 AM – 5 PM</strong> and <strong>6 PM – 8 PM</strong>{' '}
          <span className="inline-flex items-center gap-1 text-slate-500"><Utensils className="h-3 w-3" /> lunch break 1:00 – 2:00 PM (no booking)</span>. Sundays closed.
        </p>
        <div className="mt-3">
          {selectedProgram ? (
            <>
              <SlotPicker params={{ ProgramCode: selectedProgram.ProgramCode, CounsellorID: counsellorId }} value={slot} onChange={setSlot} />
              <p className="mt-3 text-[11px] text-slate-600">
                {slot.time ? (
                  <>
                    Selected: <strong>{new Date(`${slot.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</strong> at <strong>{slotRangeLabel(slot.time)}</strong>
                    {(chosenCounsellor || counsellorList[0]) && <> with <strong>{(chosenCounsellor || counsellorList[0]).Name}</strong></>}
                  </>
                ) : (
                  'Pick a date and a time.'
                )}
              </p>
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-4 text-center text-xs text-slate-500">Select your Program and Course first to see your counsellor's available slots.</p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse items-stretch gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-slate-500">Fields marked * are required. Your details are kept private.</p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-accent-600 disabled:opacity-60 sm:py-2.5"
        >
          {submitting ? 'Submitting…' : 'Submit & Start Free Employability Test'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
