import { render, screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { Empty } from "@/components/ui/Empty";

it("renderiza Empty", () => {
  render(<Empty>Vazio</Empty>);
  expect(screen.getByText("Vazio")).toBeVisible();
});
