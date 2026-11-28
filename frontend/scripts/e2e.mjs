import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const compose = ["compose", "-p", "locadora-e2e", "-f", "compose.e2e.yml"];
function docker(args) {
  return spawnSync("docker", [...compose, ...args], {
    cwd: root,
    stdio: "inherit",
  });
}
let status = 1;
try {
  const up = docker(["up", "-d", "--build", "--wait", "--wait-timeout", "180"]);
  if (up.status !== 0) {
    console.error(up.error ?? "Falha ao iniciar infraestrutura E2E.");
  } else {
    const result = spawnSync(
      process.execPath,
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        ...process.argv.slice(2),
      ],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          E2E_API_URL: "http://127.0.0.1:18000/api/v1",
          E2E_EMPLOYEE_EMAIL: "employee-e2e@example.com",
          E2E_EMPLOYEE_PASSWORD: "E2eOnlyPassword123!",
        },
      },
    );
    status = result.status ?? 1;
    if (status !== 0) docker(["logs", "--tail", "100"]);
  }
} finally {
  const down = docker(["down", "-v"]);
  if (down.status !== 0) status = 1;
}
process.exitCode = status;
