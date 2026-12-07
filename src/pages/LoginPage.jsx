import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Database,
  Eye,
  ArrowRight,
  Lock,
  UserPlus,
  CheckCircle2,
  EyeOff,
  GraduationCap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { appConfig } from '../config/appConfig';
import { ROLES } from '../utils/constants';
import { PortalHeader } from '../components/layout/PortalHeader';
import { BrandFooter } from '../components/layout/BrandFooter';
import { masterService } from '../services/masterService';
import { DEFAULT_DASHBOARDS } from '../config/seedData';

export function LoginPage() {
  const { login, registerEmployee, previewMode, isConfigured, togglePreviewMode } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // signin | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [signup, setSignup] = useState({
    Name: '',
    Email: '',
    Phone: '',
    Role: ROLES.COUNSELLOR,
    Password: '',
    ConfirmPassword: '',
  });
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [dashboards, setDashboards] = useState(DEFAULT_DASHBOARDS);
  const [chosenDashboards, setChosenDashboards] = useState([]);

  useEffect(() => {
    if (mode !== 'signup') return;
    masterService.getDashboards().then((d) => d?.length && setDashboards(d)).catch(() => {});
  }, [mode, previewMode]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password, usePreview: previewMode });
      toast.success(`Welcome, ${user.name} (${user.role})`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!signup.Name.trim() || !signup.Email.trim()) {
      return toast.error('Full name and email are required.');
    }
    const cleanPhone = signup.Phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return toast.error('Enter a valid 10-digit mobile number starting with 6–9.');
    }
    if (signup.Password.length < 6) {
      return toast.error('Password must be at least 6 characters.');
    }
    if (signup.Password !== signup.ConfirmPassword) {
      return toast.error('Passwords do not match.');
    }

    if (chosenDashboards.length === 0) {
      return toast.error('Please select the course program(s) / dashboard(s) you will work on.');
    }

    setLoading(true);
    try {
      await registerEmployee({
        AssignedPrograms: chosenDashboards,
        Name: signup.Name.trim(),
        Email: signup.Email.trim(),
        Phone: cleanPhone,
        Role: signup.Role,
        Password: signup.Password,
      });
      setSignupSuccess(true);
      toast.success('Registration submitted for Admin approval.');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: ShieldCheck, tone: 'text-emerald-400', text: 'Role-based access — Super Admin, Counsellor / Trainee logins are approved by Admin.' },
    { icon: Lock, tone: 'text-amber-400', text: 'Approved staff update only their granted tabs; only Super Admin can delete records.' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <PortalHeader
        notice="Staff & Admin Workspace · Authorised users only"
        tagline="Candidate Management ERP — Staff Portal"
        to="/"
        label="Student Registration"
        shortLabel="Student"
        icon={GraduationCap}
      />
      <div
        className="flex flex-1 items-center justify-center px-3 py-6 sm:px-4 sm:py-10"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(21,46,83,0.07) 1px, transparent 0)', backgroundSize: '22px 22px' }}
      >
        <div className="mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid md:grid-cols-5">
          {/* Left panel */}
          <div className="order-2 flex flex-col justify-between bg-gradient-to-b from-[#0a2a5c] to-[#082147] p-6 text-white sm:p-8 md:order-none md:col-span-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-300 uppercase">
                <ShieldCheck className="h-3.5 w-3.5" /> Staff Workspace
              </div>
              <h1 className="mt-4 text-xl leading-snug font-bold text-white">HTD Candidate ERP &amp; CRM</h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Manage enquiries, employability tests, counselling slots, application fees and the full 12-stage HTD lifecycle across all seven dashboards.
              </p>

              <ul className="mt-5 space-y-3 text-xs text-slate-200">
                {features.map(({ icon: Icon, tone, text }) => (
                  <li key={text} className="flex items-start gap-2.5 rounded-lg bg-white/5 p-2.5">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <Link
                to="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <GraduationCap className="h-4 w-4 text-accent-500" />
                Go to Student Enquiry &amp; Assessment Portal
              </Link>
            </div>
          </div>

        {/* Right panel */}
        <div className="p-5 sm:p-8 md:col-span-3">
          {/* Compact branding on phones (the full brand panel moves below the form) */}
          <div className="mb-4 flex items-center gap-3 md:hidden">
            <img src={appConfig.LOGO} alt="" className="h-11 w-11 shrink-0 rounded-full object-contain" />
            <div>
              <div className="text-sm font-bold text-navy-900">{appConfig.ORGANIZATION_NAME}</div>
              <div className="text-[11px] text-slate-500">Staff &amp; Admin Portal</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => { setMode('signin'); setSignupSuccess(false); }}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  mode === 'signin' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('signup'); setSignupSuccess(false); }}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  mode === 'signup' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                First-Time Registration
              </button>
            </div>

            {isConfigured ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700">
                <Database className="h-3.5 w-3.5" /> Connected to Google Sheets
              </span>
            ) : null}
          </div>

          {mode === 'signin' ? (
            <>
              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Password *</label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-300 py-2 pr-10 pl-3 text-sm focus:border-navy-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  {loading ? 'Verifying...' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Default credentials are shown only in demo (Preview) mode — never on the live site */}
              {previewMode ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-600">
                  <strong>Demo login:</strong> Super Admin email is{' '}
                  <code className="font-semibold text-navy-800">superadmin@disciples.edu</code> (password{' '}
                  <code className="font-semibold text-navy-800">Admin@123</code>). Counsellors and Employees must register or be added by Admin and approved before signing in.
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-600">
                  Counsellors and Employees must register (First-Time Registration) or be added by the Super Admin, and be approved before signing in.
                  Forgot your password? Contact your Super Admin.
                </div>
              )}
            </>
          ) : signupSuccess ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold text-emerald-950">Approval Request Submitted</h3>
              <p className="mt-1 text-xs text-emerald-800">
                Your <strong>{signup.Role}</strong> account for <strong>{signup.Email}</strong> is now{' '}
                <strong>Pending Admin Approval</strong>. Once Admin approves your login and grants your tabs, you can sign in.
              </p>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="mt-4 rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignUp} className="mt-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={signup.Name}
                    onChange={(e) => setSignup((s) => ({ ...s, Name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">10-Digit Mobile *</label>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={signup.Phone}
                    onChange={(e) => setSignup((s) => ({ ...s, Phone: e.target.value.replace(/\D/g, '') }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={signup.Email}
                    onChange={(e) => setSignup((s) => ({ ...s, Email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Account Type *</label>
                  <select
                    value={signup.Role}
                    onChange={(e) => setSignup((s) => ({ ...s, Role: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value={ROLES.COUNSELLOR}>Counsellor / Trainee</option>
                  </select>
                </div>
              </div>
              <fieldset>
                <legend className="mb-1 block font-medium text-slate-700">Course program / dashboard you will handle *</legend>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {dashboards.map((d) => {
                    const on = chosenDashboards.includes(d.DashboardCode);
                    return (
                      <label
                        key={d.DashboardCode}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${on ? 'border-navy-500 bg-navy-50' : 'border-slate-200 hover:bg-slate-50'}`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setChosenDashboards((c) => (on ? c.filter((x) => x !== d.DashboardCode) : [...c, d.DashboardCode]))
                          }
                        />
                        <span>
                          <span className="font-mono font-semibold text-navy-700">{d.DashboardCode}</span> · {d.DashboardName}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">Admin uses this to assign you as the counsellor for programs in these dashboards.</p>
              </fieldset>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Create Password (min 6 chars) *</label>
                  <input
                    type="password"
                    required
                    value={signup.Password}
                    onChange={(e) => setSignup((s) => ({ ...s, Password: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={signup.ConfirmPassword}
                    onChange={(e) => setSignup((s) => ({ ...s, ConfirmPassword: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-600 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {loading ? 'Submitting Request...' : 'Request Admin Approval'}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
      <BrandFooter compact />
    </div>
  );
}
