import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRedirect from "./components/RoleRedirect";
import Logo from "./components/Logo";

// Route-level code splitting: each screen loads only when visited, instead
// of everyone paying for the whole app (charts, spreadsheet export, every
// admin screen) on the very first page load. Matters a lot on the patchy
// connections some campuses have.
const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const TeacherDashboard = lazy(() => import("./pages/TeacherDashboard"));
const Attendance = lazy(() => import("./pages/Attendance"));
const Grades = lazy(() => import("./pages/Grades"));
const StudentRecord = lazy(() => import("./pages/StudentRecord"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminSchool = lazy(() => import("./pages/AdminSchool"));
const AdminStaff = lazy(() => import("./pages/AdminStaff"));
const AdminWhitelist = lazy(() => import("./pages/AdminWhitelist"));
const Analytics = lazy(() => import("./pages/Analytics"));
const NotFound = lazy(() => import("./pages/NotFound"));

const ADMIN_ROLES = ["org_admin", "school_admin"];

function PageLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-paper">
      <Logo size={34} withWordmark={false} />
      <div className="w-5 h-5 border-2 border-moss-300 border-t-moss-600 rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/app" element={<RoleRedirect />} />

          <Route path="/teacher" element={<ProtectedRoute><TeacherDashboard /></ProtectedRoute>} />
          <Route path="/teacher/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
          <Route path="/teacher/attendance/:sectionId" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
          <Route path="/teacher/grades" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
          <Route path="/teacher/grades/:sectionId" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
          <Route path="/teacher/student/:studentId" element={<ProtectedRoute><StudentRecord /></ProtectedRoute>} />

          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute roles={ADMIN_ROLES}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/staff" element={<ProtectedRoute roles={ADMIN_ROLES}><AdminStaff /></ProtectedRoute>} />
          <Route path="/admin/whitelist" element={<ProtectedRoute roles={ADMIN_ROLES}><AdminWhitelist /></ProtectedRoute>} />
          <Route path="/admin/schools" element={<ProtectedRoute roles={ADMIN_ROLES}><AdminSchool /></ProtectedRoute>} />
          <Route path="/admin/schools/:schoolId" element={<ProtectedRoute roles={ADMIN_ROLES}><AdminSchool /></ProtectedRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
