import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { session } from "@/lib/api/session";
import { tokens } from "../../../helpers/fixtures";

// Capture both real Axios instances on module initialization; mock only transport.
vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  vi.spyOn(actual.default, "create");
  return actual;
});
const refreshApi = vi
  .mocked(axios.create)
  .mock.results.find(
    (result) => result.type === "return" && result.value !== api,
  )!.value as AxiosInstance;
const originalAdapter = api.defaults.adapter;
const originalRefreshAdapter = refreshApi.defaults.adapter;
const renewed = {
  ...tokens,
  accessToken: "new-access",
  refreshToken: "new-refresh",
};
function response(
  config: InternalAxiosRequestConfig,
  data: unknown,
  status = 200,
) {
  return { config, data, status, statusText: String(status), headers: {} };
}
function denied(config: InternalAxiosRequestConfig) {
  return new AxiosError(
    "Unauthorized",
    undefined,
    config,
    undefined,
    response(config, { detail: "Token inválido" }, 401),
  );
}
beforeEach(() => session.set(tokens));
afterEach(() => {
  api.defaults.adapter = originalAdapter;
  refreshApi.defaults.adapter = originalRefreshAdapter;
});

it("renova token após 401 e repete a requisição com novo Bearer", async () => {
  const transport = vi.fn(async (config: InternalAxiosRequestConfig) => {
    if (config.headers.get("Authorization") === "Bearer access")
      throw denied(config);
    expect(config.headers.get("Authorization")).toBe("Bearer new-access");
    return response(config, { ok: true });
  });
  const renew = vi.fn(async (config: InternalAxiosRequestConfig) => {
    expect(config.url).toBe("/auth/refresh");
    expect(JSON.parse(config.data)).toEqual({
      refreshToken: tokens.refreshToken,
    });
    return response(config, renewed);
  });
  api.defaults.adapter = transport;
  refreshApi.defaults.adapter = renew;
  expect((await api.get("/users/me")).data).toEqual({ ok: true });
  expect(transport).toHaveBeenCalledTimes(2);
  expect(renew).toHaveBeenCalledOnce();
  expect(session.get()).toEqual(renewed);
});

it("compartilha uma única renovação entre requisições simultâneas", async () => {
  api.defaults.adapter = async (config) => {
    if (config.headers.get("Authorization") === "Bearer access")
      throw denied(config);
    return response(config, config.url);
  };
  const renew = vi.fn(async (config: InternalAxiosRequestConfig) =>
    response(config, renewed),
  );
  refreshApi.defaults.adapter = renew;
  const results = await Promise.all([
    api.get("/users/me"),
    api.get("/rentals/me"),
  ]);
  expect(results.map((result) => result.data)).toEqual([
    "/users/me",
    "/rentals/me",
  ]);
  expect(renew).toHaveBeenCalledOnce();
});

it("remove a sessão quando o refresh token é rejeitado", async () => {
  api.defaults.adapter = async (config) => {
    throw denied(config);
  };
  refreshApi.defaults.adapter = async (config) => {
    throw denied(config);
  };
  await expect(api.get("/users/me")).rejects.toMatchObject({ status: 401 });
  expect(session.get()).toBeNull();
});

it("não entra em loop se a requisição repetida ainda receber 401", async () => {
  const transport = vi.fn(async (config: InternalAxiosRequestConfig) => {
    throw denied(config);
  });
  const renew = vi.fn(async (config: InternalAxiosRequestConfig) =>
    response(config, renewed),
  );
  api.defaults.adapter = transport;
  refreshApi.defaults.adapter = renew;
  await expect(api.get("/users/me")).rejects.toMatchObject({ status: 401 });
  expect(transport).toHaveBeenCalledTimes(2);
  expect(renew).toHaveBeenCalledOnce();
});

it("preserva a sessão em falha transitória de rede durante renovação", async () => {
  api.defaults.adapter = async (config) => {
    throw denied(config);
  };
  refreshApi.defaults.adapter = async (config) => {
    throw new AxiosError("Network Error", "ERR_NETWORK", config);
  };
  await expect(api.get("/users/me")).rejects.toMatchObject({
    message: "Não foi possível conectar ao servidor.",
  });
  expect(session.get()).toEqual(tokens);
});
