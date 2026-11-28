import { expect, it } from "vitest";
import { dateTime } from "@/lib/formatters";
it("formata data em português respeitando fuso local", () => {
  const value = "2026-01-01T12:00:00Z";
  expect(dateTime(value)).toBe(new Date(value).toLocaleString("pt-BR"));
});
