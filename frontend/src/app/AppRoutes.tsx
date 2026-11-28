import { BrowserRouter, Route, Routes, Link } from "react-router-dom";

import AuthPage from "@/features/auth/pages/AuthPage";
import CatalogPage from "@/features/movies/pages/CatalogPage";
import MovieDetail from "@/features/movies/pages/MovieDetail";
import CreateMoviePage from "@/features/movies/pages/CreateMoviePage";
import CartPage from "@/features/rentals/pages/CartPage";
import { RentalDetail } from "@/features/rentals/pages/RentalDetail";
import { RentalsPage } from "@/features/rentals/pages/RentalsPage";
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
          <Route path="movies/:movieId" element={<MovieDetail />} />
          <Route element={<Protected />}>
            <Route path="profile" element={<ProfilePage />} />
            <Route path="rentals" element={<RentalsPage />} />
            <Route path="rentals/:rentalId" element={<RentalDetail />} />
          </Route>
          <Route element={<Protected role="CUSTOMER" />}>
            <Route path="cart" element={<CartPage />} />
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
