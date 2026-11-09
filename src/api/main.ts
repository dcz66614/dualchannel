// T010 — Dashboard API entry point. Loopback only (127.0.0.1).
// Usage: node dist/api/main.js [--port 8123]

import { createApiServer, repoRootFromDist } from "./server.js";

const args = process.argv.slice(2);
let port = 8123;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--port" && args[i + 1] !== undefined) {
    port = Number(args[i + 1]);
    i += 1;
  }
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`invalid --port value: ${port}`);
  process.exit(1);
}

const server = createApiServer({ rootDir: repoRootFromDist(), port, host: "127.0.0.1" });
server.listen(port, "127.0.0.1", () => {
  console.log(`DualChannel dashboard API listening on http://127.0.0.1:${port} (loopback only)`);
});
