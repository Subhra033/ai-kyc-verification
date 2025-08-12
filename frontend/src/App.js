import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from './components/ui/toaster';
import { useAuthStore } from './stores/authStore';

// Pages
import LoginPage from './pages/LoginPage';
import CustomerDashboard from './pages/CustomerDashboard';
import VerifierDashboard from './pages/VerifierDashboard';
import DocumentUpload from './pages/DocumentUpload';
import DocumentVerification from './pages/DocumentVerification';
import DocumentStatus from './pages/DocumentStatus';
import KYCApplication from './pages/KYCApplication';
import KYCApplicationsReview from './pages/KYCApplicationsReview';
import ProfilePage from './pages/ProfilePage';
import VeriTrustBankLanding from './pages/VeriTrustBankLanding';

// Components
import LoadingSpinner from './components/LoadingSpinner';
import Navigation from './components/Navigation';

function App() {
  const { user, isLoading, initialize } = useAuthStore();

  useEffect(() => {
    // Initialize auth store when app loads
    const initAuth = async () => {
      await initialize();
    };
    initAuth();
  }, [initialize]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-background">
        {user && <Navigation />}
        <Routes>
          {/* Public routes */}
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <VeriTrustBankLanding />} />
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/dashboard" />} />
          
          {/* Protected routes */}
          <Route path="/dashboard" element={
            user ? (
              user.role === 'customer' ? <CustomerDashboard /> : <VerifierDashboard />
            ) : <Navigate to="/login" />
          } />
          
          {/* Customer routes */}
          <Route path="/upload" element={
            user?.role === 'customer' ? <DocumentUpload /> : <Navigate to="/" />
          } />
          <Route path="/document-status" element={
            user?.role === 'customer' ? <DocumentStatus /> : <Navigate to="/" />
          } />
          <Route path="/kyc-application" element={
            user?.role === 'customer' ? <KYCApplication /> : <Navigate to="/" />
          } />
          
          {/* Verifier routes */}
          <Route path="/verification" element={
            user?.role === 'verifier' || user?.role === 'admin' ? <DocumentVerification /> : <Navigate to="/" />
          } />
          <Route path="/kyc-applications-review" element={
            user?.role === 'verifier' || user?.role === 'admin' ? <KYCApplicationsReview /> : <Navigate to="/" />
          } />
          
          {/* KYC Applications route - accessible only by verifiers and admins */}
          <Route path="/kyc-applications" element={
            user?.role === 'verifier' || user?.role === 'admin' ? <KYCApplicationsReview /> : <Navigate to="/dashboard" />
          } />
          
          {/* Common routes */}
          <Route path="/profile" element={
            user ? <ProfilePage /> : <Navigate to="/login" />
          } />
          
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
        
        <Toaster />
      </div>
    </Router>
  );
}

export default App; 