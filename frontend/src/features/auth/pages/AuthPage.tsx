import { useState, type SubmitEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import { ErrorNotice } from "@/components/ui/ErrorNotice";

import { useRegister } from "../hooks/useRegister";
import { useAuth } from "../hooks/useAuth";

export default function AuthPage({ register = false }: { register?: boolean }) {
  const auth = useAuth();
  const registration = useRegister();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (auth.signedIn) return <Navigate to="/" replace />;

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError(null);
    try {
      if (register)
        await registration.mutateAsync({
          name: String(form.get("name")).trim(),
          email,
          password,
        });
      await auth.login(email, password);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Link to="/" className="muted">
          ← Voltar ao catálogo
        </Link>
        <h1>{register ? "Crie sua conta" : "Bem-vindo de volta"}</h1>
        <p>
          {register
            ? "Cadastre-se para alugar seus filmes favoritos."
            : "Entre para acessar sua conta na locadora."}
        </p>
        <form onSubmit={submit}>
          {register && (
            <label>
              Nome
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
              />
            </label>
          )}
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            Senha
            <input
              name="password"
              type="password"
              required
              minLength={register ? 8 : undefined}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <ErrorNotice error={error} />
          <button className="primary" disabled={busy}>
            {busy ? "Aguarde…" : register ? "Cadastrar" : "Entrar"}
          </button>
        </form>
        <p>
          {register ? (
            <>
              Já tem conta? <Link to="/login">Entrar</Link>
            </>
          ) : (
            <>
              Não tem conta? <Link to="/register">Cadastre-se</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
