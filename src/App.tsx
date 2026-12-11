import type { ComponentType, ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

// Layouts
import PatientLayout from './layouts/PatientLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';
import BookAppointment from './pages/BookAppointment'; 
import PatientMessages from './pages/patient/PatientMessages';
import PatientProfile from './pages/patient/PatientProfile';
import HealthRecords from './pages/patient/HealthRecords';

// Doctor Pages
import OverviewPage from './pages/OverviewPage';
import AppointmentsPage from './pages/AppointmentsPage';
import AvailabilityPage from './pages/AvailabilityPage';
import MessagesPage from './pages/MessagesPage';
import AttendancePage from './pages/AttendancePage';
import FollowUpPage from './pages/FollowUpPage';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import AdminAppointments from './pages/AdminAppointments';
import FacilityDashboard from './pages/FacilityDashboard';

const ProtectedRouteWithChildren = ProtectedRoute as ComponentType<{
  allowedRoles: string[];
  children: ReactNode;
}>;

function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/patient/signup" element={<SignUpPage />} />
        <Route path="/doctor/signup" element={<SignUpPage />} />

        {/* Patient Routes */}
        <Route 
          path="/patient" 
          element={
            <ProtectedRouteWithChildren allowedRoles={['MOTHER']}>
              <PatientLayout />
            </ProtectedRouteWithChildren>
          }
        >
          <Route index element={<Navigate to="/patient/dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="messages" element={<PatientMessages />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="records" element={<HealthRecords />} />
        </Route>

        {/* Doctor Routes */}
        <Route 
          path="/doctor" 
          element={
            <ProtectedRouteWithChildren allowedRoles={['HEALTH_WORKER']}>
              <DashboardLayout />
            </ProtectedRouteWithChildren>
          }
        >
          <Route index element={<Navigate to="/doctor/dashboard" replace />} />
          <Route path="dashboard" element={<OverviewPage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="availability" element={<AvailabilityPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="follow-up" element={<FollowUpPage />} />
        </Route>

        {/* Facility Admin Routes */}
        <Route 
          path="/facility" 
          element={
            <ProtectedRouteWithChildren allowedRoles={['FACILITY_ADMIN']}>
              <DashboardLayout />
            </ProtectedRouteWithChildren>
          }
        >
          <Route index element={<FacilityDashboard />} />
          <Route path="staff" element={<FacilityDashboard />} />
          <Route path="appointments" element={<FacilityDashboard />} />
        </Route>

        {/* Platform Admin Routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRouteWithChildren allowedRoles={['ADMIN']}>
              <DashboardLayout />
            </ProtectedRouteWithChildren>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="facilities" element={<AdminDashboard />} />
          <Route path="workers" element={<AdminDashboard />} />
          <Route path="patients" element={<AdminDashboard />} />
          <Route path="appointments" element={<AdminAppointments />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;