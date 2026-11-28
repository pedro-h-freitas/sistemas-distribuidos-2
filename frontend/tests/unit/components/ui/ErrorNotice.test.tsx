import { render, screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { ErrorNotice } from "@/components/ui/ErrorNotice";

import { ApiError } from "@/lib/api/errors";
it("mostra detalhes do erro apenas quando existe", () => {
  const { rerender } = render(<ErrorNotice error={null} />);
  expect(screen.queryByRole("alert")).toBeNull();
  rerender(
    <ErrorNotice
      error={
        new ApiError("Inválido", 422, undefined, undefined, [
          { location: "email", message: "Obrigatório" },
        ])
      }
    />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("email: Obrigatório");
});
