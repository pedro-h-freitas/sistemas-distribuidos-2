import { useState, type SubmitEvent } from "react";
import { useNavigate, Link } from "react-router-dom";

import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";

import { useSaveMovie } from "../hooks/useSaveMovie";
import type { Movie } from "../types";

export default function MovieForm({
  movie,
  onCancel,
}: {
  movie?: Movie;
  onCancel?: () => void;
}) {
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const mutation = useSaveMovie(movie?.id);

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();

    if (!get("title")) {
      setError(new Error("Informe um título."));
      return;
    }

    setError(null);

    mutation.mutate(
      {
        title: get("title"),
        description: get("description") || null,
        genre: get("genre") || null,
        releaseDate: get("releaseDate") || null,
        durationMinutes: get("durationMinutes")
          ? Number(get("durationMinutes"))
          : null,
      },
      {
        onSuccess: (result) => {
          if (onCancel) onCancel();
          else navigate(`/movies/${result.id}`);
        },
      },
    );
  }

  return (
    <section className="panel form-panel">
      <Heading
        title={movie ? "Editar filme" : "Cadastrar filme"}
        subtitle="Preencha as informações do título."
      />
      <form onSubmit={submit}>
        <label>
          Título
          <input
            name="title"
            required
            maxLength={255}
            defaultValue={movie?.title}
          />
        </label>
        <label>
          Descrição
          <textarea
            name="description"
            rows={4}
            defaultValue={movie?.description ?? ""}
          />
        </label>
        <label>
          Gênero
          <input
            name="genre"
            maxLength={100}
            defaultValue={movie?.genre ?? ""}
          />
        </label>
        <div className="form-row">
          <label>
            Data de lançamento
            <input
              name="releaseDate"
              type="date"
              defaultValue={movie?.releaseDate ?? ""}
            />
          </label>
          <label>
            Duração (minutos)
            <input
              name="durationMinutes"
              type="number"
              min={1}
              step={1}
              defaultValue={movie?.durationMinutes ?? ""}
            />
          </label>
        </div>
        <ErrorNotice error={error || mutation.error} />
        <div className="actions">
          <button className="primary" disabled={mutation.isPending}>
            Salvar filme
          </button>
          {onCancel ? (
            <button type="button" onClick={onCancel}>
              Cancelar
            </button>
          ) : (
            <Link className="button" to="/movies/manage">
              Cancelar
            </Link>
          )}
        </div>
      </form>
    </section>
  );
}
