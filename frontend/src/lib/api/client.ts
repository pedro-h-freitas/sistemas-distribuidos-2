import axios, { type InternalAxiosRequestConfig } from "axios";
import { env } from "../env";
import { normalizeApiError } from "./errors";
import { session, type Tokens } from "./session";

const baseURL = env.apiUrl;

export const api = axios.create({ baseURL, withCredentials: false });

const refreshApi = axios.create({ baseURL });

type RetryConfig = InternalAxiosRequestConfig & {
  retried?: boolean;
  sentToken?: string;
  generation?: number;
};

let refreshing: Promise<Tokens> | null = null;

api.interceptors.request.use((config: RetryConfig) => {
  const token = session.get()?.accessToken;
  if (token && !["/auth/login", "/auth/register"].includes(config.url ?? "")) {
    config.headers.set("Authorization", `Bearer ${token}`);
    config.sentToken = token;
    config.generation = session.generation();
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw normalizeApiError(error);
    const config = error.config as RetryConfig | undefined;
    const current = session.get();
    if (
      error.response?.status !== 401 ||
      !config ||
      config.retried ||
      !config.sentToken ||
      !current ||
      config.generation !== session.generation()
    )
      throw normalizeApiError(error);
    config.retried = true;
    if (current.accessToken !== config.sentToken) {
      // A concurrent request may already have refreshed the token.
      return api(config);
    }
    if (!refreshing) {
      refreshing = refreshApi
        .post<Tokens>("/auth/refresh", { refreshToken: current.refreshToken })
        .then(({ data }) => {
          if (session.get() !== current) throw new Error("Sessão alterada.");
          session.set(data, true);
          return data;
        })
        .catch((cause: unknown) => {
          if (
            session.get() === current &&
            axios.isAxiosError(cause) &&
            [400, 401, 403].includes(cause.response?.status ?? 0)
          )
            session.set(null);
          throw normalizeApiError(cause);
        })
        .finally(() => {
          refreshing = null;
        });
    }
    await refreshing;
    if (config.generation !== session.generation())
      throw new Error("Sessão alterada.");
    return api(config);
  },
);
