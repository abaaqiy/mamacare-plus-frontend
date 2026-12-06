import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import DashboardLayout from './layouts/DashboardLayout';
import AppointmentsPage from './pages/AppointmentsPage';
import OverviewPage from './pages/OverviewPage';
import MessagesPage from './pages/MessagesPage';
import AttendancePage from './pages/AttendancePage';
import FollowUpPage from './pages/FollowUpPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminAppointments from './pages/AdminAppointments'; // <-- IMPORT THIS
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const userString = localStorage.getItem('mamacare_user');
  let isAdmin = false;
  try {
    if (userString) isAdmin = JSON.parse(userString).role === 'ADMIN';
  } catch (e) {}

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Navigate to={isAdmin ? '/admin' : '/overview'} replace />} />
            
            {/* PROVIDER ROUTES */}
            <Route element={<ProtectedRoute allowedRoles={['HEALTH_WORKER']} />}>
              <Route path="overview" element={<OverviewPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="follow-up" element={<FollowUpPage />} />
            </Route>
            
            {/* ADMIN ROUTES */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="admin" element={<AdminDashboard />} /> 
              <Route path="admin/facilities" element={<AdminDashboard />} /> 
              <Route path="admin/workers" element={<AdminDashboard />} /> 
              <Route path="admin/patients" element={<AdminDashboard />} /> 
              <Route path="admin/appointments" element={<AdminAppointments />} /> {/* <-- NEW ROUTE */}
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;