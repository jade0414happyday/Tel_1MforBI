/* eslint-env node */
/* frontend/serve_static.js - zero-deps static server for TEL frontend */

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname; // .../frontend
const HOST = process.env.TEL_FE_HOST || "127.0.0.1";
const PORT_RAW = process.env.TEL_FE_PORT || "5173";
const PORT = Number.isFinite(Number(PORT_RAW)) ? Number(PORT_RAW) : 5173;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function safeJoin(root, reqPath) {
  // prevent directory traversal
  const cleaned = decodeURIComponent(reqPath.split("?")[0]).replace(/\\/g, "/");
  const rel = cleaned.replace(/^\/+/, "");
  const full = path.resolve(root, rel);
  if (!full.startsWith(path.resolve(root))) return null;
  return full;
}

async function readFileStat(p) {
  try {
    const st = await fs.promises.stat(p);
    return st.isFile() ? st : null;
  } catch {
    return null;
  }
}

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url || "/";
  const target = safeJoin(ROOT, urlPath);

  if (!target) {
    return send(res, 400, { "Content-Type": "application/json; charset=utf-8" }, JSON.stringify({ error: "bad_path" }));
  }

  // default document
  let filePath = target;
  if (urlPath === "/" || urlPath.startsWith("/?")) {
    filePath = path.join(ROOT, "index.html");
  }

  // If folder path, try index.html
  const st = await readFileStat(filePath);
  if (!st) {
    // graceful favicon: avoid noisy 404 if absent
    if (urlPath.startsWith("/favicon.ico")) {
      return send(res, 204, {}, "");
    }
    return send(res, 404, { "Content-Type": "application/json; charset=utf-8" }, JSON.stringify({ error: "not_found", path: urlPath }));
  }

  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME[ext] || "application/octet-stream";

  try {
    const buf = await fs.promises.readFile(filePath);
    send(res, 200, {
      "Content-Type": ct,
      "Cache-Control": "no-cache",
    }, buf);
  } catch (e) {
    send(res, 500, { "Content-Type": "application/json; charset=utf-8" }, JSON.stringify({ error: "read_failed", message: String(e && e.message || e) }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[TEL-FE] static server: http://${HOST}:${PORT}/ (root=${ROOT})`);
});
