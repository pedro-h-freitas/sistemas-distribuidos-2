import { useUpdateProfile } from "../../auth/hooks/useUpdateProfile";
import { Link } from "react-router-dom";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { dateTime } from "@/lib/formatters";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";

import { UserForm } from "../components/UserForm";

export function ProfilePage() {
  const { user } = useAuth();
  const mutation = useUpdateProfile();

  if (!user) return <Loading />;

  return (
    <>
      <Heading
        title="Meu perfil"
        subtitle="Consulte e atualize seus dados pessoais."
      />
      <section className="panel form-panel">
        <p className="muted">
          {user.role === "EMPLOYEE" ? "Funcionário" : "Cliente"} · Cadastro em{" "}
          {dateTime(user.createdAt)}
        </p>
        <UserForm
          key={`${user.id}:${user.name}:${user.email}`}
          user={user}
          busy={mutation.isPending}
          error={mutation.error}
          onSave={(data) =>
            mutation.mutate({ name: data.name, email: data.email })
          }
        />
        {mutation.isSuccess && (
          <p className="notice success" role="status">
            Perfil atualizado com sucesso.
          </p>
        )}
      </section>
      <Link to="/">Voltar ao catálogo</Link>
    </>
  );
}
