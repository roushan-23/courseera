import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import StudentLayout from './components/StudentLayout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AboutPage from './pages/AboutPage';
import AdminDashboard from './pages/AdminDashboard';
import AssignmentsPage from './pages/AssignmentsPage';
import CertificatesPage from './pages/CertificatesPage';
import ChallengesPage from './pages/ChallengesPage';
import CheckoutPage from './pages/CheckoutPage';
import CommunityPage from './pages/CommunityPage';
import ContactPage from './pages/ContactPage';
import CourseDetailPage from './pages/CourseDetailPage';
import CoursePlayerPage from './pages/CoursePlayerPage';
import CoursesPage from './pages/CoursesPage';
import FaqPage from './pages/FaqPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import GoogleCallbackPage from './pages/GoogleCallbackPage';
import HomePage from './pages/HomePage';
import InstructorDashboard from './pages/InstructorDashboard';
import LeaderboardPage from './pages/LeaderboardPage';
import LearningMaterialsPage from './pages/LearningMaterialsPage';
import LiveClassesPage from './pages/LiveClassesPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import PaymentFailedPage from './pages/PaymentFailedPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PricingPage from './pages/PricingPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import QuizzesPage from './pages/QuizzesPage';
import RazorpaySandboxPage from './pages/RazorpaySandboxPage';
import RecordedClassesPage from './pages/RecordedClassesPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import RoadmapsPage from './pages/RoadmapsPage';
import StudentAchievementsPage from './pages/StudentAchievementsPage';
import StudentCoursesPage from './pages/StudentCoursesPage';
import StudentDashboard from './pages/StudentDashboard';
import StudentProfilePage from './pages/StudentProfilePage';
import StudentSettingsPage from './pages/StudentSettingsPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import WeeklyTestsPage from './pages/WeeklyTestsPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/roadmaps" element={<RoadmapsPage />} />
                <Route path="/courses/:idOrSlug" element={<CourseDetailPage />} />
                <Route path="/signup" element={<RegisterPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<LoginPage role="student" />} />
                <Route path="/instructor-login" element={<LoginPage role="instructor" />} />
                <Route path="/admin-login" element={<LoginPage role="admin" />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/certificates" element={<CertificatesPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />

                {/* Dedicated Course Learning Player */}
                <Route
                  path="/learn/:idOrSlug"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <CoursePlayerPage />
                    </ProtectedRoute>
                  }
                />

                {/* Separate Student Portal Pages with Sidebar */}
                <Route
                  path="/student/dashboard"
                  element={
                    <ProtectedRoute roles={['student', 'admin']}>
                      <StudentLayout><StudentDashboard /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/my-courses"
                  element={
                    <ProtectedRoute roles={['student', 'admin']}>
                      <StudentLayout><StudentCoursesPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/live-classes"
                  element={<LiveClassesPage />}
                />
                <Route
                  path="/student/materials"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <StudentLayout><LearningMaterialsPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/assignments"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <StudentLayout><AssignmentsPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/tests"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <StudentLayout><WeeklyTestsPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/achievements"
                  element={
                    <ProtectedRoute roles={['student', 'admin']}>
                      <StudentLayout><StudentAchievementsPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/profile"
                  element={
                    <ProtectedRoute roles={['student', 'admin']}>
                      <StudentLayout><StudentProfilePage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/settings"
                  element={
                    <ProtectedRoute roles={['student', 'admin']}>
                      <StudentLayout><StudentSettingsPage /></StudentLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Direct routes & aliases */}
                <Route path="/dashboard" element={<Navigate to="/student/dashboard" replace />} />
                <Route path="/live-classes" element={<LiveClassesPage />} />
                <Route
                  path="/recorded-classes"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <RecordedClassesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/materials"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <LearningMaterialsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/challenges"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <ChallengesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quizzes"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <QuizzesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tests"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <WeeklyTestsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assignments"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <AssignmentsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Checkout & Payment Pages */}
                <Route
                  path="/checkout/:idOrSlug"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/gateway/razorpay-sandbox/:orderId"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <RazorpaySandboxPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/payment/success"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <PaymentSuccessPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/payment/failed"
                  element={
                    <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                      <PaymentFailedPage />
                    </ProtectedRoute>
                  }
                />

                {/* Instructor & Admin Dashboards */}
                <Route
                  path="/instructor/dashboard"
                  element={
                    <ProtectedRoute roles={['instructor', 'admin']}>
                      <InstructorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* 404 Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
