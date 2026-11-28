import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Pagination } from "@/components/ui/Pagination";

it("respeita limites da paginação", async () => {
  const change = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(
    <Pagination page={1} total={21} onChange={change} />,
  );
  expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Próxima" }));
  expect(change).toHaveBeenCalledWith(2);
  rerender(<Pagination page={2} total={21} onChange={change} />);
  expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Anterior" }));
  expect(change).toHaveBeenCalledWith(1);
});
