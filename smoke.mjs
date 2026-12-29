import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
const server = spawn(
  "java",
  [
    "-jar",
    "target/bitsbids-1.0.jar",
    "--server.port=18188",
    "--spring.datasource.url=jdbc:h2:mem:browser;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
  ],
  { stdio: "inherit" },
);
try {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error("Test server stopped");
    if (
      await fetch("http://127.0.0.1:18188/api")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await delay(250);
  }
  await import("./preview.mjs");
  await import("./check.mjs");
} finally {
  server.kill();
}
