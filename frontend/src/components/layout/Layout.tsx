import { NavLink, Outlet, Link } from "react-router-dom";
import { useState } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { ErrorNotice } from "../ui/ErrorNotice";
import { Loading } from "../ui/Loading";

export default function Layout() {
  const auth = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const employee = auth.user?.role === "EMPLOYEE";
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" to="/">
          ◈{" "}
          <span>
            Locadora<small>GESTÃO DE FILMES</small>
          </span>
        </Link>
        <nav aria-label="Menu principal">
          <NavLink to="/" end>
            Catálogo
          </NavLink>
          {auth.user &&
            (employee ? (
              <>
                <NavLink to="/movies/manage">Gerenciar filmes</NavLink>
                <NavLink to="/rentals">Aluguéis</NavLink>
                <NavLink to="/users">Usuários</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/rentals">Meus aluguéis</NavLink>
              </>
            ))}
          {auth.user && <NavLink to="/profile">Meu perfil</NavLink>}
        </nav>
        <div className="sidebar-bottom">
          {auth.user ? (
            <>
              <strong>{auth.user.name}</strong>
              <small>{employee ? "Funcionário" : "Cliente"}</small>
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await auth.logout();
                  } catch (e) {
                    setError(e);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Sair
              </button>
            </>
          ) : (
            <Link className="button primary" to="/login">
              Entrar
            </Link>
          )}
        </div>
      </aside>
      <main className="main">
        <ErrorNotice error={error} />
        {auth.loading ? (
          <Loading />
        ) : auth.signedIn && !auth.user ? (
          <>
            <ErrorNotice error={auth.error} />
            <button onClick={auth.retry}>Tentar novamente</button>
            <button
              onClick={() => {
                void auth.logout().catch(setError);
              }}
            >
              Encerrar sessão
            </button>
          </>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
