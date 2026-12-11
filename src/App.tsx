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
import BookAppointment from './pages/BookAppointment'; 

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
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientMessages from './pages/patient/PatientMessages';

function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/patient/signup" element={<SignUpPage />} />
        <Route path="/doctor/signup" element={<SignUpPage />} /> {/* Will be blocked inside the component */}

        {/* Patient Routes */}
        <Route element={<ProtectedRoute allowedRoles={['MOTHER']} />}>
          <Route path="/patient" element={<PatientLayout />}>
            <Route index element={<Navigate to="/patient/dashboard" replace />} />
            <Route path="dashboard" element={<PatientDashboard />} />
            <Route path="book" element={<BookAppointment />} />
            <Route path="messages" element={<PatientMessages />} />
            <Route path="profile" element={<MessagesPage />} />
            <Route path="records" element={<Navigate to="/patient/dashboard" replace />} />
          </Route>
        </Route>

        {/* Doctor Routes */}
        <Route element={<ProtectedRoute allowedRoles={['HEALTH_WORKER']} />}>
          <Route path="/doctor" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/doctor/dashboard" replace />} />
            <Route path="dashboard" element={<OverviewPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="availability" element={<AvailabilityPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="follow-up" element={<FollowUpPage />} />
          </Route>
        </Route>

        {/* Facility Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['FACILITY_ADMIN']} />}>
          <Route path="/facility" element={<DashboardLayout />}>
            <Route index element={<FacilityDashboard />} />
            <Route path="staff" element={<FacilityDashboard />} />
            <Route path="appointments" element={<FacilityDashboard />} />
          </Route>
        </Route>

        {/* Platform Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="facilities" element={<AdminDashboard />} />
            <Route path="workers" element={<AdminDashboard />} />
            <Route path="patients" element={<AdminDashboard />} />
            <Route path="appointments" element={<AdminAppointments />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;