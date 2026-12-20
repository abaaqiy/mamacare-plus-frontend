import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

// Layouts
import PatientLayout from './layouts/PatientLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import SplashPage from './pages/SplashPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import VerifyOtpPage from './pages/VerifyOtpPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';
import BookAppointment from './pages/BookAppointment';
import BookingConfirmedPage from './pages/BookingConfirmedPage';
import PatientMessages from './pages/patient/PatientMessages';
import PatientProfile from './pages/patient/PatientProfile';
import HealthRecords from './pages/patient/HealthRecords';

// Patient Onboarding Pages — exact PascalCase to match files on disk
import PatientOnboarding from './pages/patient/PatientOnboarding';
import PatientOnboardingStep2 from './pages/patient/PatientOnboardingstep2';
import PatientOnboardingStep3 from './pages/patient/PatientOnboardingstep3';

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

function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Routes>
        {/* Splash on first load */}
        <Route path="/" element={<SplashPage />} />

        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/patient/signup" element={<SignUpPage />} />
        <Route path="/doctor/signup" element={<SignUpPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Patient Onboarding — auth required, mothers only, allows incomplete onboarding */}
        <Route
          path="/patient/onboarding"
          element={
            <ProtectedRoute allowedRoles={['MOTHER']} allowIncompleteOnboarding>
              <PatientOnboarding />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/onboarding/step-2"
          element={
            <ProtectedRoute allowedRoles={['MOTHER']} allowIncompleteOnboarding>
              <PatientOnboardingStep2 />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/onboarding/step-3"
          element={
            <ProtectedRoute allowedRoles={['MOTHER']} allowIncompleteOnboarding>
              <PatientOnboardingStep3 />
            </ProtectedRoute>
          }
        />

        {/* Patient Routes */}
        <Route
          path="/patient"
          element={
            <ProtectedRoute allowedRoles={['MOTHER']}>
              <PatientLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/patient/dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="booking-confirmed/:appointmentId" element={<BookingConfirmedPage />} />
          <Route path="find-doctor" element={<Navigate to="/patient/book" replace />} />
          <Route path="messages" element={<PatientMessages />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="records" element={<HealthRecords />} />
        </Route>

        {/* Doctor Routes */}
        <Route
          path="/doctor"
          element={
            <ProtectedRoute allowedRoles={['HEALTH_WORKER']}>
              <DashboardLayout />
            </ProtectedRoute>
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
            <ProtectedRoute allowedRoles={['FACILITY_ADMIN']}>
              <DashboardLayout />
            </ProtectedRoute>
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
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <DashboardLayout />
            </ProtectedRoute>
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