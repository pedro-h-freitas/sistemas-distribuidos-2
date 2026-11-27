import { useState, type SubmitEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Empty } from "@/components/ui/Empty";
import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useActiveRental } from "@/features/rentals/hooks/useActiveRental";
import { useCart } from "@/features/rentals/hooks/useCart";

import MovieForm from "../components/MovieForm";
import { CopyStatusBadge } from "../components/CopyStatusBadge";
import { useMovieChange } from "../hooks/useMovieChange";
import { useMovieCopies } from "../hooks/useMovieCopies";
import { useMovie } from "../hooks/useMovie";
import type { CopyStatus } from "../types";

export default function MovieDetail() {
  const { movieId = "" } = useParams();
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const employee = user?.role === "EMPLOYEE";
  const customer = user?.role === "CUSTOMER";
  const movie = useMovie(movieId);
  const copies = useMovieCopies(movieId, user?.role);
  const active = useActiveRental(user?.id, customer);
  const change = useMovieChange();

  function addCopies(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    change.mutate({
      kind: "createCopies",
      id: movieId,
      quantity: Number(form.get("quantity")),
      status: form.get("status") as Exclude<CopyStatus, "rented">,
    });
  }

  if (movie.isPending) return <Loading />;

  if (!movie.data) return <ErrorNotice error={movie.error} />;

  const data = movie.data;

  return (
    <>
      <Link to={employee ? "/movies/manage" : "/"} className="back">
        ← Voltar aos filmes
      </Link>
      {editing ? (
        <MovieForm movie={data} onCancel={() => setEditing(false)} />
      ) : (
        <>
          <Heading
            title={data.title}
            subtitle={
              [
                data.genre,
                data.releaseDate,
                data.durationMinutes ? `${data.durationMinutes} min` : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Detalhes do filme"
            }
          >
            {employee && (
              <div className="actions">
                <button onClick={() => setEditing(true)}>Editar</button>
                <button
                  className="danger"
                  disabled={change.isPending}
                  onClick={() => {
                    if (window.confirm("Excluir este filme do acervo?"))
                      change.mutate(
                        { kind: "removeMovie", id: movieId },
                        { onSuccess: () => navigate("/movies/manage") },
                      );
                  }}
                >
                  Excluir
                </button>
              </div>
            )}
          </Heading>
          <section className="panel">
            <h2>Sinopse</h2>
            <p>{data.description || "Sem sinopse cadastrada."}</p>
          </section>
        </>
      )}
      <ErrorNotice error={change.error} />
      {!user ? (
        <div className="panel">
          <Link to="/login">Entre para selecionar cópias e alugar.</Link>
        </div>
      ) : (
        <section className="panel">
          <h2>{employee ? "Cópias do acervo" : "Cópias disponíveis"}</h2>
          {employee && (
            <form className="inline-form" onSubmit={addCopies}>
              <label>
                Quantidade
                <input
                  type="number"
                  name="quantity"
                  min={1}
                  max={100}
                  defaultValue={1}
                  required
                />
              </label>
              <label>
                Status
                <select name="status">
                  <option value="available">Disponível</option>
                  <option value="maintenance">Manutenção</option>
                </select>
              </label>
              <button className="primary" disabled={change.isPending}>
                Adicionar cópias
              </button>
            </form>
          )}
          {customer && active.data && (
            <p className="notice">
              Você já possui um aluguel ativo.{" "}
              <Link to="/rentals">Realize a devolução</Link> antes de alugar
              novamente.
            </p>
          )}
          <ErrorNotice error={customer ? active.error : null} />
          <ErrorNotice error={copies.error} />
          {copies.isPending && <Loading />}
          {copies.data &&
            (copies.data.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Cópia</th>
                      <th>Status</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {copies.data.map((copy) => (
                      <tr key={copy.id}>
                        <td className="identifier">{copy.id}</td>
                        <td>
                          <CopyStatusBadge status={copy.status} />
                        </td>
                        <td>
                          {employee ? (
                            <div className="actions">
                              <button
                                disabled={
                                  change.isPending || copy.status === "rented"
                                }
                                onClick={() =>
                                  change.mutate({
                                    kind: "updateCopy",
                                    id: copy.id,
                                    status:
                                      copy.status === "available"
                                        ? "maintenance"
                                        : "available",
                                  })
                                }
                              >
                                {copy.status === "available"
                                  ? "Manutenção"
                                  : "Disponibilizar"}
                              </button>
                              <button
                                className="danger"
                                disabled={
                                  change.isPending || copy.status === "rented"
                                }
                                onClick={() => {
                                  if (window.confirm("Excluir esta cópia?"))
                                    change.mutate({
                                      kind: "removeCopy",
                                      id: copy.id,
                                    });
                                }}
                              >
                                Excluir
                              </button>
                            </div>
                          ) : (
                            <button
                              disabled={
                                active.isPending ||
                                active.isError ||
                                !!active.data ||
                                copy.status !== "available"
                              }
                              onClick={() =>
                                cart.toggle({ id: copy.id, title: data.title })
                              }
                            >
                              {cart.items.some((x) => x.id === copy.id)
                                ? "Remover do carrinho"
                                : "Adicionar ao carrinho"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>Nenhuma cópia encontrada.</Empty>
            ))}
          {customer && (
            <Link className="button primary" to="/cart">
              Ver carrinho ({cart.items.length})
            </Link>
          )}
        </section>
      )}
    </>
  );
}
