import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Guards a portal: you must be signed in, must have changed your temporary password, and your role must match.
// Admins may open every portal; managers and employees only their own.
export default function ProtectedRoute({ portal, children }) {
  const { user, role, loading } = useAuth();
  if (loading) return <p className="muted" style={{ padding: 40 }}>Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (role !== portal && role !== "admin") return <Navigate to={`/${role}`} replace />;
  return children;
}
