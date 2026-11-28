import { type SubmitEvent } from "react";

import { ErrorNotice } from "@/components/ui/ErrorNotice";

import type { User, UserCreate } from "../types";

export function UserForm({
  user,
  onSave,
  onCancel,
  busy,
  error,
}: {
  user?: User;
  onSave: (data: UserCreate) => void;
  onCancel?: () => void;
  busy: boolean;
  error: unknown;
}) {
  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    onSave({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password") ?? ""),
    });
  }
  return (
    <form onSubmit={submit}>
      <label>
        Nome
        <input
          name="name"
          required
          minLength={2}
          maxLength={120}
          defaultValue={user?.name}
        />
      </label>
      <label>
        E-mail
        <input name="email" type="email" required defaultValue={user?.email} />
      </label>
      {!user && (
        <label>
          Senha
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
          />
        </label>
      )}
      <ErrorNotice error={error} />
      <div className="actions">
        <button className="primary" disabled={busy}>
          Salvar
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
