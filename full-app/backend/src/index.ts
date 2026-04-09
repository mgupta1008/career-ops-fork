import express from "express";

const port = Number(process.env.PORT || 5001);

const app = express();

app.get("/health", (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "backend" }));
    return;
  }

  res.writeHead(200, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      service: "backend",
      message: "Backend is running",
      path: req.url,
    }),
  );
});

app.listen(port, () => {
  console.log(`[backend] listening on ${port}`);
});
