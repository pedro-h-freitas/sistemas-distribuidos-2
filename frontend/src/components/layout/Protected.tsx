import { Navigate, Outlet, Link } from "react-router-dom";

import { useAuth } from "@/features/auth/hooks/useAuth";
import type { Role } from "@/features/users/types";
import { Empty } from "../ui/Empty";
import { Loading } from "../ui/Loading";

export function Protected({ role }: { role?: Role }) {
  const auth = useAuth();
  if (!auth.signedIn) return <Navigate to="/login" replace />;
  if (auth.loading || !auth.user) return <Loading />;
  if (role && auth.user.role !== role)
    return (
      <Empty>
        Acesso não autorizado. <Link to="/">Voltar ao catálogo</Link>
      </Empty>
    );
  return <Outlet />;
}
