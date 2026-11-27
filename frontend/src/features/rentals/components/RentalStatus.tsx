import type { Rental } from "../types";

export function RentalStatus({ rental }: { rental: Rental }) {
  return (
    <span className={`status ${rental.returnedAt ? "available" : "rented"}`}>
      {rental.returnedAt ? "Devolvido" : "Ativo"}
    </span>
  );
}
