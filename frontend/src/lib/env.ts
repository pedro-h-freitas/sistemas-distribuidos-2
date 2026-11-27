import { z } from "zod";

const envSchema = z.object({
  VITE_APP_ENV: z
    .enum(["local", "development", "homologation", "production"])
    .default("local"),

  VITE_API_URL: z.url(),
});

const result = envSchema.safeParse(import.meta.env);

if (!result.success) {
  console.error("Invalid environment variables:", z.treeifyError(result.error));

  throw new Error("Invalid environment variables");
}

const parsed = result.data;

const apiUrl = new URL(parsed.VITE_API_URL);

const localHostnames = ["localhost", "127.0.0.1"];
if (
  parsed.VITE_APP_ENV === "local" &&
  typeof window !== "undefined" &&
  localHostnames.includes(window.location.hostname) &&
  localHostnames.includes(apiUrl.hostname)
) {
  apiUrl.hostname = window.location.hostname;
}

export const env = {
  appEnv: parsed.VITE_APP_ENV,

  apiUrl: apiUrl.toString().replace(/\/$/, ""),

  isLocal: parsed.VITE_APP_ENV === "local",
  isDevelopment: parsed.VITE_APP_ENV === "development",
  isHomologation: parsed.VITE_APP_ENV === "homologation",
  isProduction: parsed.VITE_APP_ENV === "production",
} as const;
