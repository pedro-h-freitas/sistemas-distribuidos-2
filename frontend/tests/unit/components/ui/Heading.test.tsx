import { render, screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { Heading } from "@/components/ui/Heading";

it("renderiza Heading", () => {
  render(
    <Heading title="Título" subtitle="Subtítulo">
      Ação
    </Heading>,
  );
  expect(screen.getByRole("heading", { name: "Título" })).toBeVisible();
  expect(screen.getByText("Subtítulo")).toBeVisible();
  expect(screen.getByText("Ação")).toBeVisible();
});
