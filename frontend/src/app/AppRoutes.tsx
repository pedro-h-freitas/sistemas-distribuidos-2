import { BrowserRouter, Route, Routes, Link } from "react-router-dom";

import AuthPage from "@/features/auth/pages/AuthPage";
import CatalogPage from "@/features/movies/pages/CatalogPage";
import CreateMoviePage from "@/features/movies/pages/CreateMoviePage";
import { ProfilePage } from "@/features/users/pages/ProfilePage";
import { UsersPage } from "@/features/users/pages/UsersPage";
import Layout from "@/components/layout/Layout";
import { Empty } from "@/components/ui/Empty";
import { Protected } from "@/components/layout/Protected";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<CatalogPage />} />
          <Route path="login" element={<AuthPage key="login" />} />
          <Route
            path="register"
            element={<AuthPage key="register" register />}
          />
          <Route element={<Protected />}>
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route element={<Protected role="EMPLOYEE" />}>
            <Route
              path="movies/manage"
              element={<CatalogPage key="manage" manage />}
            />
            <Route path="movies/new" element={<CreateMoviePage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>
          <Route
            path="*"
            element={
              <Empty>
                Página não encontrada. <Link to="/">Voltar ao catálogo</Link>
              </Empty>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
