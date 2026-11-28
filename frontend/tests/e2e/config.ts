const target = new URL(
  process.env.E2E_API_URL ?? "http://127.0.0.1:18000/api/v1",
);
// VITE_APP_ENV=local rewrites loopback hostname to the browser's hostname.
if (target.hostname === "localhost") target.hostname = "127.0.0.1";
export const apiUrl = target.toString().replace(/\/$/, "");
export const employeeEmail =
  process.env.E2E_EMPLOYEE_EMAIL ?? "employee-e2e@example.com";
export const employeePassword =
  process.env.E2E_EMPLOYEE_PASSWORD ?? "E2eOnlyPassword123!";
