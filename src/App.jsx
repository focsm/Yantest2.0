import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './hooks/useAuth.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ParticipantLayout from './layouts/ParticipantLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import ParticipantDashboard from './pages/participant/Dashboard.jsx';
import Instructions from './pages/participant/Instructions.jsx';
import Exam from './pages/participant/Exam.jsx';
import Submitted from './pages/participant/Submitted.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import Participants from './pages/admin/Participants.jsx';
import Batches from './pages/admin/Batches.jsx';
import Domains from './pages/admin/Domains.jsx';
import Topics from './pages/admin/Topics.jsx';
import Questions from './pages/admin/Questions.jsx';
import Assessments from './pages/admin/Assessments.jsx';
import Reports from './pages/admin/Reports.jsx';
import AuditLogs from './pages/admin/AuditLogs.jsx';
import Settings from './pages/admin/Settings.jsx';

function Home() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.Account_Status === 'Pending') return <Navigate to="/register" replace />;
  return <Navigate to={user.Role === 'Admin' ? '/admin' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<ProtectedRoute role="pending"><Register /></ProtectedRoute>} />
      <Route path="/exam/:attemptId" element={<ProtectedRoute role="participant"><Exam /></ProtectedRoute>} />
      <Route element={<ProtectedRoute role="participant"><ParticipantLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<ParticipantDashboard />} />
        <Route path="/assessment/:assignmentId" element={<Instructions />} />
        <Route path="/submitted" element={<Submitted />} />
      </Route>
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="participants" element={<Participants />} />
        <Route path="batches" element={<Batches />} />
        <Route path="domains" element={<Domains />} />
        <Route path="topics" element={<Topics />} />
        <Route path="questions" element={<Questions />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="reports" element={<Reports />} />
        <Route path="audit" element={<AuditLogs />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
