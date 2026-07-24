import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-paper">
      <Logo size={34} withWordmark={false} />
      <div className="w-5 h-5 border-2 border-moss-300 border-t-moss-600 rounded-full animate-spin" />
    </div>
  );
}

export default function ProtectedRoute({ roles, children }) {
  const { session, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  if (!profile) return <LoadingScreen />;
  if (roles && !roles.includes(profile.role)) {
    return <Navigate to="/teacher" replace />;
  }
  return children;
}
