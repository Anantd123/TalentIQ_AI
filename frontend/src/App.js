import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import JobPostingPage from './pages/JobPostingPage';
import ResumeUploadPage from './pages/ResumeUploadPage';
import MatchingPage from './pages/MatchingPage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import DashboardPage from './pages/DashboardPage';
import HRDashboardPage from './pages/HRDashboardPage';
import ViewJobsPage from './pages/ViewJobsPage';
import ComparePage from "./pages/ComparePage";
import SettingsPage from './pages/SettingsPage';

import CandidateRiya from './pages/CandidateRiya';
import CandidateAman from './pages/CandidateAman';
import CandidatePriya from './pages/CandidatePriya';
import CandidateKunal from './pages/CandidateKunal';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route path="/hr-dashboard" element={<ProtectedRoute><HRDashboardPage /></ProtectedRoute>} />
        <Route path="/job-posting" element={<ProtectedRoute><JobPostingPage /></ProtectedRoute>} />
        <Route path="/jobs" element={<ProtectedRoute><ViewJobsPage /></ProtectedRoute>} />
        <Route path="/resume-upload" element={<ProtectedRoute><ResumeUploadPage /></ProtectedRoute>} />
        <Route path="/matching" element={<ProtectedRoute><MatchingPage /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

        <Route path="/candidate-profile" element={<CandidateProfilePage />} />
        <Route path="/Settings" element={<SettingsPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/candidate-riya" element={<CandidateRiya />} />
        <Route path="/candidate-aman" element={<CandidateAman />} />
        <Route path="/candidate-priya" element={<CandidatePriya />} />
        <Route path="/candidate-kunal" element={<CandidateKunal />} />
      </Routes>
    </Router>
  );
}

export default App;
