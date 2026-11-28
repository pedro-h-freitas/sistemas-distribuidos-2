import { render, screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { Loading } from "@/components/ui/Loading";

it("renderiza Loading", () => {
  render(<Loading />);
  expect(screen.getByRole("status")).toBeVisible();
});
