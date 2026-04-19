import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { Web3Provider } from './context/Web3Context';

import Home from './pages/Home';
import Login from './pages/Login';
import DashboardDoctor from './pages/DashboardDoctor';
import DashboardPatient from './pages/DashboardPatient';
import DashboardStaff from './pages/DashboardStaff';
import DashboardNurse from './pages/DashboardNurse';
import DashboardAdmin from './pages/DashboardAdmin';
import Verification from './pages/Verification';
import Hospitals from './pages/Hospitals';
import ThemeSwitcher from './components/ThemeSwitcher';

const ProtectedRoute = ({ children, allowedRoles, requireVerification = false }) => {
  const { user, loading } = React.useContext(AuthContext);

  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  
  if (requireVerification && (user.role === 'DOCTOR' || user.role === 'NURSE') && !user.isVerified) {
    return <Navigate to="/verification" />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Web3Provider>
        <Router>
          <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-300">
            <ThemeSwitcher />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/hospitals" element={<Hospitals />} />
              
              <Route path="/verification" element={
                <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}>
                  <Verification />
                </ProtectedRoute>
              } />

              <Route path="/dashboard/doctor/*" element={
                <ProtectedRoute allowedRoles={['DOCTOR']} requireVerification={true}>
                  <DashboardDoctor />
                </ProtectedRoute>
              } />
              
              <Route path="/dashboard/patient/*" element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <DashboardPatient />
                </ProtectedRoute>
              } />
              
              <Route path="/dashboard/staff/*" element={
                <ProtectedRoute allowedRoles={['STAFF']}>
                  <DashboardStaff />
                </ProtectedRoute>
              } />

              <Route path="/dashboard/nurse/*" element={
                <ProtectedRoute allowedRoles={['NURSE']} requireVerification={true}>
                  <DashboardNurse />
                </ProtectedRoute>
              } />

              <Route path="/dashboard/admin/*" element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <DashboardAdmin />
                </ProtectedRoute>
              } />
            </Routes>
          </div>
        </Router>
      </Web3Provider>
    </AuthProvider>
  );
}

export default App;
