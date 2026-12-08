import React, { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { StudentPortalPage } from './pages/StudentPortalPage';

const page = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));
const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage');
const EnquiriesPage = page(() => import('./pages/EnquiriesPage'), 'EnquiriesPage');
const CandidatesPage = page(() => import('./pages/CandidatesPage'), 'CandidatesPage');
const CandidateProfilePage = page(() => import('./pages/CandidateProfilePage'), 'CandidateProfilePage');
const AssessmentsPage = page(() => import('./pages/AssessmentsPage'), 'AssessmentsPage');
const CounsellingPage = page(() => import('./pages/CounsellingPage'), 'CounsellingPage');
const FollowUpsPage = page(() => import('./pages/FollowUpsPage'), 'FollowUpsPage');
const InterviewsPage = page(() => import('./pages/InterviewsPage'), 'InterviewsPage');
const OffersPage = page(() => import('./pages/OffersPage'), 'OffersPage');
const PaymentsPage = page(() => import('./pages/PaymentsPage'), 'PaymentsPage');
const JoiningPage = page(() => import('./pages/JoiningPage'), 'JoiningPage');
const TrainingPage = page(() => import('./pages/TrainingPage'), 'TrainingPage');
const ResultsPage = page(() => import('./pages/ResultsPage'), 'ResultsPage');
const ReportsPage = page(() => import('./pages/ReportsPage'), 'ReportsPage');
const SettingsPage = page(() => import('./pages/SettingsPage'), 'SettingsPage');
const FormBuilderPage = page(() => import('./pages/FormBuilderPage'), 'FormBuilderPage');
const BanksPage = page(() => import('./pages/MasterPages'), 'BanksPage');
const EmployeesPage = page(() => import('./pages/MasterPages'), 'EmployeesPage');
const ProgramsPage = page(() => import('./pages/MasterPages'), 'ProgramsPage');

const PageLoading = () => (
  <div className="flex h-64 items-center justify-center text-sm text-slate-500">Loading…</div>
);

export default function App() {
  return (
    <ErrorBoundary>
    <AuthProvider>
    <DashboardProvider>
      <Toaster position="top-center" toastOptions={{ duration: 3500, style: { fontSize: '14px', maxWidth: '420px' } }} />
      <HashRouter>
        <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<StudentPortalPage />} />
          <Route path="/register" element={<StudentPortalPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<ProtectedRoute moduleKey="dashboard"><DashboardPage /></ProtectedRoute>} />
            <Route path="/candidates" element={<ProtectedRoute moduleKey="candidates"><CandidatesPage /></ProtectedRoute>} />
            <Route path="/candidates/:id" element={<ProtectedRoute moduleKey="candidates"><CandidateProfilePage /></ProtectedRoute>} />
            <Route path="/enquiries" element={<ProtectedRoute moduleKey="enquiries"><EnquiriesPage /></ProtectedRoute>} />
            <Route path="/assessments" element={<ProtectedRoute moduleKey="assessments"><AssessmentsPage /></ProtectedRoute>} />
            <Route path="/counselling" element={<ProtectedRoute moduleKey="counselling"><CounsellingPage /></ProtectedRoute>} />
            <Route path="/follow-ups" element={<ProtectedRoute moduleKey="followUps"><FollowUpsPage /></ProtectedRoute>} />
            <Route path="/application-fee" element={<ProtectedRoute moduleKey="applicationFee"><PaymentsPage paymentType="Application Fee" /></ProtectedRoute>} />
            <Route path="/interviews" element={<ProtectedRoute moduleKey="interviews"><InterviewsPage /></ProtectedRoute>} />
            <Route path="/offers" element={<ProtectedRoute moduleKey="offers"><OffersPage /></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute moduleKey="payments"><PaymentsPage paymentType="Program Fee" /></ProtectedRoute>} />
            <Route path="/joining" element={<ProtectedRoute moduleKey="joining"><JoiningPage /></ProtectedRoute>} />
            <Route path="/training" element={<ProtectedRoute moduleKey="training"><TrainingPage /></ProtectedRoute>} />
            <Route path="/banks" element={<ProtectedRoute moduleKey="banks"><BanksPage /></ProtectedRoute>} />
            <Route path="/programs" element={<ProtectedRoute moduleKey="programs"><ProgramsPage /></ProtectedRoute>} />
            <Route path="/form-builder" element={<ProtectedRoute moduleKey="formBuilder"><FormBuilderPage /></ProtectedRoute>} />
            <Route path="/employees" element={<ProtectedRoute moduleKey="employees"><EmployeesPage /></ProtectedRoute>} />
            <Route path="/results" element={<ProtectedRoute moduleKey="candidates"><ResultsPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute moduleKey="reports"><ReportsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute moduleKey="settings"><SettingsPage /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </HashRouter>
    </DashboardProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
}
