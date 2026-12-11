import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import AnimalsPage from './pages/AnimalsPage';
import AnimalDetailPage from './pages/AnimalDetailPage';
import ApplyPage from './pages/ApplyPage';
import ApplicantDashboard from './pages/ApplicantDashboard';
import ShelterDashboard from './pages/ShelterDashboard';
import AnimalFormPage from './pages/AnimalFormPage';
import AdminDashboard from './pages/AdminDashboard';
import ProfilePage from './pages/ProfilePage';
import FavoritesPage from './pages/FavoritesPage';
import NotificationsPage from './pages/NotificationsPage';
import PetQuizPage from './pages/PetQuizPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/animals" element={<AnimalsPage />} />
          <Route path="/animals/:id" element={<AnimalDetailPage />} />
          <Route path="/quiz" element={<PetQuizPage />} />

          <Route
            path="/apply/:id"
            element={
              <ProtectedRoute allowedRoles={['applicant']}>
                <ApplyPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/favorites"
            element={
              <ProtectedRoute allowedRoles={['applicant']}>
                <FavoritesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['applicant']}>
                <ApplicantDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/shelter-dashboard"
            element={
              <ProtectedRoute allowedRoles={['shelter']}>
                <ShelterDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/add-animal"
            element={
              <ProtectedRoute allowedRoles={['shelter']}>
                <AnimalFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/edit-animal/:id"
            element={
              <ProtectedRoute allowedRoles={['shelter']}>
                <AnimalFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['applicant', 'shelter', 'admin']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute allowedRoles={['applicant', 'shelter', 'admin']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}
