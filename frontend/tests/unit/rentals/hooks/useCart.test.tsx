import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { useCart } from "@/features/rentals/hooks/useCart";

it("useCart exige CartProvider", () => {
  expect(() => renderHook(() => useCart())).toThrow("CartProvider ausente");
});
