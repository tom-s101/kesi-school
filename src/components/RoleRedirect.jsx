import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";

function Redirector() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "org_admin" || profile?.role === "school_admin";
  return <Navigate to={isAdmin ? "/admin" : "/teacher"} replace />;
}

export default function RoleRedirect() {
  return (
    <ProtectedRoute>
      <Redirector />
    </ProtectedRoute>
  );
}
