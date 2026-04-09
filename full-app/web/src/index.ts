import http from "node:http";

const port = Number(process.env.PORT || 3000);
const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Full App Web</title>
    <style>
      body { font-family: ui-sans-serif, system-ui; padding: 24px; }
      code { background: #f4f4f5; padding: 2px 6px; border-radius: 6px; }
    </style>
  </head>
  <body>
    <h1>Web Service Running</h1>
    <p>API base: <code>${apiBase}</code></p>
    <p>Health: <code>/health</code></p>
  </body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "web" }));
    return;
  }

  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`[web] listening on ${port}`);
});
