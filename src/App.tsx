import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './layouts/DashboardLayout';
import AppointmentsPage from './pages/AppointmentsPage';
import OverviewPage from './pages/OverviewPage';
import MessagesPage from './pages/MessagesPage';
import AttendancePage from './pages/AttendancePage';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  // Determine where the root "/" should redirect based on role
  const userString = localStorage.getItem('mamacare_user');
  const isAdmin = userString ? JSON.parse(userString).role === 'ADMIN' : false;

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DashboardLayout />}>
            {/* Redirect root to /admin for admins, /overview for workers */}
            <Route index element={<Navigate to={isAdmin ? '/admin' : '/overview'} replace />} />
            
            <Route path="overview" element={<OverviewPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="admin" element={<AdminDashboard />} /> 
          </Route>
        </Route>
      </Routes>
    </Router>
  );
}

export default App;