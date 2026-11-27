import { Link } from "react-router-dom";

import type { Movie } from "../types";

export function MovieCard({
  movie,
  manage,
}: {
  movie: Movie;
  manage: boolean;
}) {
  return (
    <article className="movie-card">
      <div className="poster" aria-hidden="true">
        <span>▣</span>
        <small>{movie.genre || "FILME"}</small>
      </div>
      <div className="movie-body">
        <h2>{movie.title}</h2>
        <p className="muted">
          {[
            movie.genre,
            movie.releaseDate?.slice(0, 4),
            movie.durationMinutes ? `${movie.durationMinutes} min` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Sem informações adicionais"}
        </p>
        <p className="description">{movie.description || "Sem sinopse."}</p>
        <Link className="button" to={`/movies/${movie.id}`}>
          {manage ? "Gerenciar / detalhes" : "Ver detalhes"}
        </Link>
      </div>
    </article>
  );
}
