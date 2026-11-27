import { useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { Empty } from "@/components/ui/Empty";
import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";

import { MovieCard } from "../components/MovieCard";
import { useMovies } from "../hooks/useMovies";

export default function CatalogPage({ manage = false }: { manage?: boolean }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [available, setAvailable] = useState(true);

  const onlyAvailable = !manage && available;
  const query = useMovies(page, search, genre, onlyAvailable);

  return (
    <>
      <Heading
        title={manage ? "Gerenciar filmes" : "Catálogo de filmes"}
        subtitle={
          manage
            ? "Administre os títulos e as cópias do acervo."
            : "Encontre seu próximo filme favorito."
        }
      >
        {manage && (
          <Link className="button primary" to="/movies/new">
            + Novo filme
          </Link>
        )}
      </Heading>
      <div className="filters">
        <label>
          Buscar título
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Digite o título"
          />
        </label>
        <label>
          Gênero
          <input
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
            placeholder="Todos os gêneros"
          />
        </label>
        {!manage && (
          <label className="check">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => {
                setAvailable(e.target.checked);
                setPage(1);
              }}
            />
            Somente disponíveis
          </label>
        )}
      </div>
      <ErrorNotice error={query.error} />
      {query.isPending && <Loading />}
      {query.data && (
        <>
          {query.data.items.length === 0 && (
            <Empty>Nenhum filme encontrado.</Empty>
          )}
          <div className="movie-grid">
            {query.data.items.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                manage={manage || user?.role === "EMPLOYEE"}
              />
            ))}
          </div>
          <Pagination
            page={page}
            total={query.data.total}
            size={query.data.pageSize}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}
