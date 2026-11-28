import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useAuth } from "@/features/auth/hooks/useAuth";

it("useAuth exige AuthProvider", () => {
  expect(() => renderHook(() => useAuth())).toThrow("AuthProvider ausente");
});
