import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Web3Provider } from './context/Web3Context';

import { AuthContext } from './context/contexts';
import Home from './pages/Home';
import ThemeSwitcher from './components/ThemeSwitcher';

const Login = React.lazy(() => import('./pages/Login'));
const DashboardPatient = React.lazy(() => import('./pages/DashboardPatient'));
const DashboardDoctor = React.lazy(() => import('./pages/DashboardDoctor'));
const DashboardNurse = React.lazy(() => import('./pages/DashboardNurse'));
const DashboardAdmin = React.lazy(() => import('./pages/DashboardAdmin'));
const DashboardStaff = React.lazy(() => import('./pages/DashboardStaff'));
const Verification = React.lazy(() => import('./pages/Verification'));
const PublicReports = React.lazy(() => import('./pages/PublicReports'));
const Hospitals = React.lazy(() => import('./pages/Hospitals'));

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
            <React.Suspense fallback={<p role="status" className="p-8 text-center">Loading…</p>}>
              <Routes>
                <Route path="*" element={<Navigate to="/" replace />} />
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/reports/:publicId?" element={<PublicReports />} />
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
            </React.Suspense>
          </div>
        </Router>
      </Web3Provider>
    </AuthProvider>
  );
}

export default App;
