import { Link, useNavigate } from "react-router-dom";

import { Empty } from "@/components/ui/Empty";
import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/features/auth/hooks/useAuth";

import { useCreateRental } from "../hooks/useCreateRental";
import { useActiveRental } from "../hooks/useActiveRental";
import { useCart } from "../hooks/useCart";

export default function CartPage() {
  const cart = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const active = useActiveRental(user?.id);
  const create = useCreateRental();

  return (
    <>
      <Heading
        title="Meu carrinho"
        subtitle="Revise as cópias selecionadas antes de confirmar."
      />
      <ErrorNotice error={active.error} />
      <ErrorNotice error={create.error} />
      {active.isPending && <Loading />}
      {active.data && (
        <p className="notice">
          Já existe um aluguel ativo.{" "}
          <Link to="/rentals">Consultar meus aluguéis</Link>.
        </p>
      )}
      {cart.items.length ? (
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Filme</th>
                  <th>Cópia</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {cart.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td className="identifier">{item.id}</td>
                    <td>
                      <button
                        disabled={create.isPending}
                        onClick={() => cart.toggle(item)}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions">
            <button
              className="primary"
              disabled={
                active.isPending ||
                active.isError ||
                !!active.data ||
                create.isPending
              }
              onClick={() =>
                create.mutate(
                  cart.items.map((x) => x.id),
                  {
                    onSuccess: (rental) => {
                      cart.clear();
                      navigate(`/rentals/${rental.id}`);
                    },
                  },
                )
              }
            >
              {create.isPending
                ? "Confirmando…"
                : `Confirmar aluguel (${cart.items.length} cópias)`}
            </button>
            <button disabled={create.isPending} onClick={cart.clear}>
              Limpar carrinho
            </button>
          </div>
        </section>
      ) : (
        <Empty>
          Seu carrinho está vazio. <Link to="/">Explorar catálogo</Link>
        </Empty>
      )}
    </>
  );
}
