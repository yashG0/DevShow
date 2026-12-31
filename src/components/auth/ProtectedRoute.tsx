import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../../auth/AuthProvider";
import { LoadingState } from "../ui/LoadingState";

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <LoadingState
        label="Checking your session..."
        minHeightClass="min-h-[65vh]"
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
