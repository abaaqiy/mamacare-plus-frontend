import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import PatientLayout from './layouts/PatientLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import RoleSelectionPage from './pages/RoleSelectionPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import AdminAppointments from './pages/AdminAppointments';

// Doctor (Healthcare Worker) Pages
import OverviewPage from './pages/OverviewPage';
import AppointmentsPage from './pages/AppointmentsPage';
import MessagesPage from './pages/MessagesPage';
import AttendancePage from './pages/AttendancePage';
import FollowUpPage from './pages/FollowUpPage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';
import FindDoctor from './pages/patient/FindDoctor';
import PatientMessages from './pages/patient/PatientMessages'; // We will build this next

function App() {
  // Determine where the root "/" should redirect if a user is already logged in
  const userString = localStorage.getItem('mamacare_user');
  let userRole = null;
  
  try {
    if (userString) {
      userRole = JSON.parse(userString).role;
    }
  } catch (e) {
    console.error("Failed to parse user data in App.tsx");
  }

  return (
    <Router>
      <Routes>
        {/* ========================================== */}
        {/* PUBLIC ROUTES */}
        {/* ========================================== */}
        <Route path="/" element={<RoleSelectionPage />} />
        
        {/* Authentication */}
        <Route path="/patient/login" element={<LoginPage />} />
        <Route path="/patient/signup" element={<SignUpPage />} />
        
        <Route path="/doctor/login" element={<LoginPage />} />
        <Route path="/doctor/signup" element={<SignUpPage />} />
        
        <Route path="/admin/login" element={<LoginPage />} />


        {/* ========================================== */}
        {/* PATIENT ROUTES (MOTHER) */}
        {/* ========================================== */}
        <Route element={<ProtectedRoute allowedRoles={['MOTHER']} />}>
          <Route path="/patient" element={<PatientLayout />}>
            <Route index element={<Navigate to="/patient/dashboard" replace />} />
            <Route path="dashboard" element={<PatientDashboard />} />
            <Route path="find-doctor" element={<FindDoctor />} />
            <Route path="messages" element={<PatientMessages />} />
          </Route>
        </Route>


        {/* ========================================== */}
        {/* DOCTOR / HEALTHCARE WORKER ROUTES */}
        {/* ========================================== */}
        <Route element={<ProtectedRoute allowedRoles={['HEALTH_WORKER']} />}>
          <Route path="/doctor" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/doctor/dashboard" replace />} />
            <Route path="dashboard" element={<OverviewPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="follow-up" element={<FollowUpPage />} />
          </Route>
        </Route>


        {/* ========================================== */}
        {/* ADMIN ROUTES */}
        {/* ========================================== */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="facilities" element={<AdminDashboard />} />
            <Route path="workers" element={<AdminDashboard />} />
            <Route path="patients" element={<AdminDashboard />} />
            <Route path="appointments" element={<AdminAppointments />} />
          </Route>
        </Route>


        {/* ========================================== */}
        {/* CATCH-ALL (Redirects unknown URLs) */}
        {/* ========================================== */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;