import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import RoleSelectionPage from './pages/RoleSelectionPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
// ... (import your dashboard layouts)

function App() {
  return (
    <Router>
      <Routes>
        {/* 1. Entry Point */}
        <Route path="/" element={<RoleSelectionPage />} />

        {/* 2. Auth Routes */}
        <Route path="/patient/login" element={<LoginPage />} />
        <Route path="/patient/signup" element={<SignUpPage />} />
        
        <Route path="/doctor/login" element={<LoginPage />} />
        <Route path="/doctor/signup" element={<SignUpPage />} />
        
        <Route path="/admin/login" element={<LoginPage />} />

        {/* 3. Dashboard Routes (We will update the ProtectedRoute logic next) */}
        {/* <Route path="/patient/dashboard" element={<PatientDashboard />} /> */}
        {/* <Route path="/doctor/dashboard" element={<DoctorDashboard />} /> */}
        {/* <Route path="/admin" element={<AdminDashboard />} /> */}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;