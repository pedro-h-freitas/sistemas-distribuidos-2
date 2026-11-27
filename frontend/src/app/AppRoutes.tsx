import { BrowserRouter, Route, Routes, Link } from "react-router-dom";
import Layout from "../components/layout/Layout";
import AuthPage from "../features/auth/pages/AuthPage";
import { Empty } from "../components/ui/Empty";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="login" element={<AuthPage key="login" />} />
          <Route
            path="register"
            element={<AuthPage key="register" register />}
          />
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
