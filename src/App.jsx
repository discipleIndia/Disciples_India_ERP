import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { DashboardPage } from './pages/DashboardPage';
import { EnquiriesPage } from './pages/EnquiriesPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { CandidateProfilePage } from './pages/CandidateProfilePage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { CounsellingPage } from './pages/CounsellingPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { InterviewsPage } from './pages/InterviewsPage';
import { OffersPage } from './pages/OffersPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { JoiningPage } from './pages/JoiningPage';
import { TrainingPage } from './pages/TrainingPage';
import { BanksPage, EmployeesPage, ProgramsPage } from './pages/MasterPages';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { FormBuilderPage } from './pages/FormBuilderPage';

export default function App() {
  return (
    <ErrorBoundary>
    <AuthProvider>
    <DashboardProvider>
      <Toaster position="top-center" toastOptions={{ duration: 3500, style: { fontSize: '14px', maxWidth: '420px' } }} />
      <HashRouter>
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
            <Route path="/reports" element={<ProtectedRoute moduleKey="reports"><ReportsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute moduleKey="settings"><SettingsPage /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </DashboardProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
}
