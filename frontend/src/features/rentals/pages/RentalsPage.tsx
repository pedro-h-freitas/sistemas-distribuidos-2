import { useState } from "react";
import { Link } from "react-router-dom";

import { Empty } from "@/components/ui/Empty";
import { ErrorNotice } from "@/components/ui/ErrorNotice";
import { Heading } from "@/components/ui/Heading";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { dateTime } from "@/lib/formatters";

import { RentalStatus } from "../components/RentalStatus";
import { CustomerName } from "../components/CustomerName";
import { useRentals } from "../hooks/useRentals";

export function RentalsPage() {
  const { user } = useAuth();
  const employee = user?.role === "EMPLOYEE";
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const query = useRentals(employee, user?.id, page, status);

  return (
    <>
      <Heading
        title={employee ? "Aluguéis" : "Meus aluguéis"}
        subtitle="Acompanhe os aluguéis ativos e o histórico de devoluções."
      />
      {employee && (
        <div className="filters">
          <label>
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="active">Ativos</option>
              <option value="returned">Devolvidos</option>
            </select>
          </label>
        </div>
      )}
      <ErrorNotice error={query.error} />
      {query.isPending && <Loading />}
      {query.data && (
        <>
          {query.data.items.length ? (
            <div className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Aluguel</th>
                    {employee && <th>Cliente</th>}
                    <th>Data</th>
                    <th>Cópias</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((rental) => (
                    <tr key={rental.id}>
                      <td className="identifier">{rental.id.slice(0, 8)}</td>
                      {employee && (
                        <td>
                          <CustomerName id={rental.userId} />
                        </td>
                      )}
                      <td>{dateTime(rental.rentedAt)}</td>
                      <td>{rental.items.length}</td>
                      <td>
                        <RentalStatus rental={rental} />
                      </td>
                      <td>
                        <Link to={`/rentals/${rental.id}`}>Ver detalhes</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Nenhum aluguel encontrado.</Empty>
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
