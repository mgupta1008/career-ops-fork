const intervalMs = Number(process.env.WORKER_HEARTBEAT_MS || 10000);

console.log("[worker] started");

setInterval(() => {
  console.log("[worker] heartbeat", new Date().toISOString());
}, intervalMs);
