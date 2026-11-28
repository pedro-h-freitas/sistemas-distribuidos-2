import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("valida e normaliza URL local para o hostname do navegador", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_APP_ENV", "local");
  vi.stubEnv("VITE_API_URL", "http://127.0.0.1:8000/api/v1/");
  const { env } = await import("@/lib/env");
  expect(env.apiUrl).toBe("http://localhost:8000/api/v1");
  expect(env.isLocal).toBe(true);
});

it("não reescreve hostname externo em produção", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_APP_ENV", "production");
  vi.stubEnv("VITE_API_URL", "https://api.example.com/api/v1/");
  const { env } = await import("@/lib/env");
  expect(env.apiUrl).toBe("https://api.example.com/api/v1");
  expect(env.isProduction).toBe(true);
  expect(env.isLocal).toBe(false);
});

it("rejeita configuração inválida", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", "not-a-url");
  vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(import("@/lib/env")).rejects.toThrow(
    "Invalid environment variables",
  );
});
