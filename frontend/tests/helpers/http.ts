import { AxiosError, type AxiosAdapter, type AxiosResponse } from "axios";
import { vi } from "vitest";
import { api } from "@/lib/api/client";
// Substitui somente o transporte: serviços, interceptors e hooks continuam reais.
export function mockHttp(
  handler: (
    method: string,
    path: string,
    body: unknown,
  ) => unknown | Promise<unknown>,
) {
  const adapter: AxiosAdapter = async (config) => {
    const body: unknown =
      typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    const data = await handler(config.method ?? "get", config.url ?? "", body);
    const response: AxiosResponse = {
      data,
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
    return response;
  };
  const spy = vi.fn(adapter);
  const original = api.defaults.adapter;
  api.defaults.adapter = spy;
  return {
    spy,
    restore: () => {
      api.defaults.adapter = original;
    },
  };
}
export function httpError(status: number, data: unknown) {
  return new AxiosError("HTTP error", undefined, undefined, undefined, {
    status,
    data,
    statusText: "Error",
    headers: {},
    config: undefined!,
  });
}
