import { testDatabase, waitForMarket } from "./test-db.mjs";
import { spawn } from "node:child_process";

const server = spawn(
  "java",
  [
    "-jar",
    "target/bitsbids-1.0.jar",
    "--server.port=18188",
    "--spring.datasource.url=" + testDatabase("browser"),
  ],
  { stdio: "inherit" },
);
try {
  await waitForMarket(server, "http://127.0.0.1:18188");
  await import("./preview.mjs");
  await import("./check.mjs");
} finally {
  server.kill();
}
