import { act, renderHook, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CartState } from "@/features/rentals/components/CartState";
import { useCart } from "@/features/rentals/hooks/useCart";
import { RentalStatus } from "@/features/rentals/components/RentalStatus";
import { rental } from "../../../helpers/fixtures";
it("seleciona, remove por ID e limpa cópias", () => {
  const { result } = renderHook(useCart, { wrapper: CartState });
  const item = { id: "c1", title: "Matrix" };
  act(() => result.current.toggle(item));
  expect(result.current.items).toEqual([item]);
  act(() => result.current.toggle({ ...item, title: "Outro" }));
  expect(result.current.items).toEqual([]);
  act(() => {
    result.current.toggle(item);
    result.current.toggle({ id: "c2", title: "Outro" });
  });
  expect(result.current.items).toHaveLength(2);
  act(() => result.current.clear());
  expect(result.current.items).toEqual([]);
});
it("diferencia aluguel ativo e devolvido", () => {
  const { rerender } = render(<RentalStatus rental={rental} />);
  expect(screen.getByText("Ativo")).toBeVisible();
  rerender(
    <RentalStatus rental={{ ...rental, returnedAt: rental.rentedAt }} />,
  );
  expect(screen.getByText("Devolvido")).toBeVisible();
});
