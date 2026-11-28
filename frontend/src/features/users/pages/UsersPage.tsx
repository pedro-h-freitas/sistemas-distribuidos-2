import { useState } from "react";

import { Empty } from "@/components/ui/Empty";
import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";

import { useUserChange } from "../hooks/useUserChange";
import { useUsers } from "../hooks/useUsers";
import { UserForm } from "../components/UserForm";
import type { User, UserUpdate } from "../types";

export function UsersPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const query = useUsers(page);
  const change = useUserChange();

  return (
    <>
      <Heading
        title="Usuários"
        subtitle="Gerencie clientes e funcionários cadastrados."
      >
        <button
          className="primary"
          onClick={() => {
            change.reset();
            setEditing("new");
          }}
        >
          + Novo funcionário
        </button>
      </Heading>
      {editing && (
        <section className="panel form-panel">
          <h2>
            {editing === "new" ? "Cadastrar funcionário" : "Editar usuário"}
          </h2>
          <UserForm
            key={editing === "new" ? "new" : editing.id}
            user={editing === "new" ? undefined : editing}
            busy={change.isPending}
            error={change.error}
            onCancel={() => setEditing(null)}
            onSave={(data) => {
              const update: UserUpdate = { name: data.name, email: data.email };
              change.mutate(
                editing === "new"
                  ? { kind: "create", data }
                  : { kind: "update", id: editing.id, data: update },
                { onSuccess: () => setEditing(null) },
              );
            }}
          />
        </section>
      )}
      <ErrorNotice error={query.error} />
      {!editing && <ErrorNotice error={change.error} />}{" "}
      {query.isPending && <Loading />}
      {query.data && (
        <>
          {query.data.items.length ? (
            <section className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Perfil</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.email}</td>
                      <td>
                        {item.role === "EMPLOYEE" ? "Funcionário" : "Cliente"}
                      </td>
                      <td>{item.deletedAt ? "Inativo" : "Ativo"}</td>
                      <td>
                        <div className="actions">
                          <button
                            disabled={change.isPending || !!item.deletedAt}
                            onClick={() => {
                              change.reset();
                              setEditing(item);
                            }}
                          >
                            Editar
                          </button>
                          <button
                            disabled={
                              change.isPending ||
                              !!item.deletedAt ||
                              item.id === user?.id
                            }
                            className="danger"
                            onClick={() => {
                              if (window.confirm(`Desativar ${item.name}?`))
                                change.mutate(
                                  { kind: "remove", id: item.id },
                                  { onSuccess: () => setEditing(null) },
                                );
                            }}
                          >
                            Desativar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <Empty>Nenhum usuário encontrado.</Empty>
          )}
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
