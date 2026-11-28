import { Link, useParams } from "react-router-dom";

import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { dateTime } from "@/lib/formatters";

import { RentalStatus } from "../components/RentalStatus";
import { CustomerName } from "../components/CustomerName";
import { useReturnRental } from "../hooks/useReturnRental";
import { useRental } from "../hooks/useRental";

export function RentalDetail() {
  const { rentalId = "" } = useParams();
  const { user } = useAuth();
  const query = useRental(rentalId);
  const action = useReturnRental(rentalId);

  if (query.isPending) return <Loading />;
  if (!query.data) return <ErrorNotice error={query.error} />;

  const rental = query.data;

  return (
    <>
      <Link className="back" to="/rentals">
        ← Voltar aos aluguéis
      </Link>
      <Heading title="Detalhes do aluguel" subtitle={rental.id}>
        <RentalStatus rental={rental} />
      </Heading>
      <section className="panel">
        <div className="details">
          <div>
            <small>Cliente</small>
            <strong>
              {user?.role === "EMPLOYEE" ? (
                <CustomerName id={rental.userId} />
              ) : (
                user?.name
              )}
            </strong>
          </div>
          <div>
            <small>Data do aluguel</small>
            <strong>{dateTime(rental.rentedAt)}</strong>
          </div>
          <div>
            <small>Devolução</small>
            <strong>
              {rental.returnedAt ? dateTime(rental.returnedAt) : "Pendente"}
            </strong>
          </div>
        </div>
        <h2>Itens do aluguel</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID da cópia</th>
                <th>Filme</th>
              </tr>
            </thead>
            <tbody>
              {rental.items.map((item) => (
                <tr key={item.id}>
                  <td className="identifier">{item.copyId}</td>
                  <td>{item.movieTitle ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ErrorNotice error={action.error} />
        {!rental.returnedAt && (
          <button
            className="primary"
            disabled={action.isPending}
            onClick={() => {
              if (window.confirm("Confirmar a devolução de todas as cópias?"))
                action.mutate();
            }}
          >
            Registrar devolução
          </button>
        )}
      </section>
    </>
  );
}
