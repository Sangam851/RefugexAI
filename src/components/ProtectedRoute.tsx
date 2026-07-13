import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!session) {
    const seen = typeof window !== "undefined" && localStorage.getItem("sajilox.welcomed") === "1";
    return (
      <Navigate
        to={seen ? "/auth" : "/welcome"}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  return <>{children}</>;
}