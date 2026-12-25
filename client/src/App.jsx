import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import CyberBackground from './components/CyberBackground';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import UrlAnalyzerPage from './pages/UrlAnalyzerPage';
import MessageAnalyzerPage from './pages/MessageAnalyzerPage';
import QrScannerPage from './pages/QrScannerPage';
import PasswordCheckerPage from './pages/PasswordCheckerPage';
import AcademyPage from './pages/AcademyPage';
import AboutPage from './pages/AboutPage';
import StudentAuthPage from './pages/StudentAuthPage';
import AdminLoginPage from './pages/AdminLoginPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="relative flex min-h-screen flex-col text-slate-100">
          <CyberBackground />
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/tools/url" element={<UrlAnalyzerPage />} />
              <Route path="/tools/message" element={<MessageAnalyzerPage />} />
              <Route path="/tools/qr" element={<QrScannerPage />} />
              <Route path="/tools/password" element={<PasswordCheckerPage />} />
              <Route path="/academy" element={<AcademyPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/auth" element={<StudentAuthPage />} />
              <Route path="/admin-login" element={<AdminLoginPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute role="student">
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}