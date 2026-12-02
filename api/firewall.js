/* eslint-env node */
const crypto = require("crypto");

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
]);

const SECRET_KEY = process.env.TEL_FIREWALL_SECRET || "TEL-SHIELD-2026-X99";
const rateWindow = new Map();
const bannedIps = new Map();

const RATE_LIMIT_MAX = 45;
const RATE_WINDOW_MS = 60 * 1000;
const BAN_DURATION_MS = 15 * 60 * 1000;
const MALICIOUS_PATTERN = /(\b(SELECT|UNION|INSERT|UPDATE|DELETE|DROP|ALTER|EXEC)\b|--|;|\/\*|\*\/)/i;

function getClientIp(req) {
  return req.headers["x-forwarded-for"]?.split(",")?.[0]?.trim() || req.socket?.remoteAddress || "unknown";
}

function buildCorsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "http://localhost:5173";
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-TEL-KEY,X-TEL-TS,X-TEL-SIG",
    "Access-Control-Max-Age": "600",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}

function block(res, headers, status, code, reason) {
  res.writeHead(status, headers);
  res.end(JSON.stringify({ ok: 0, blocked: true, code, error: reason }));
  return false;
}

function inspectRequest(req, res) {
  const origin = req.headers.origin || "";
  const headers = buildCorsHeaders(origin);
  req._fwHeaders = headers;

  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return block(res, headers, 403, "FW_ORIGIN_DENIED", "未授權的網域來源");
    res.writeHead(204, headers);
    res.end();
    return false;
  }

  const ip = getClientIp(req);
  const now = Date.now();

  if (bannedIps.has(ip)) {
    const until = bannedIps.get(ip);
    if (now < until) return block(res, headers, 429, "FW_IP_BANNED", "偵測到異常爬蟲行為，IP 已暫時封鎖");
    bannedIps.delete(ip);
  }

  const record = rateWindow.get(ip) || { count: 0, resetAt: now + RATE_WINDOW_MS };
  if (now > record.resetAt) {
    record.count = 1;
    record.resetAt = now + RATE_WINDOW_MS;
  } else {
    record.count += 1;
  }
  rateWindow.set(ip, record);

  if (record.count > RATE_LIMIT_MAX) {
    bannedIps.set(ip, now + BAN_DURATION_MS);
    return block(res, headers, 429, "FW_RATE_EXCEEDED", "請求頻率過高，觸發防爬蟲保護機制");
  }

  if (origin && !ALLOWED_ORIGINS.has(origin)) return block(res, headers, 403, "FW_CORS_BLOCKED", "來源網域不在白名單內");

  const clientKey = req.headers["x-tel-key"];
  const clientTs = Number(req.headers["x-tel-ts"]);
  const clientSig = req.headers["x-tel-sig"];

  if (!clientKey || !clientTs || !clientSig) return block(res, headers, 401, "FW_MISSING_AUTH", "缺少防火牆安全通行憑證");
  if (!Number.isFinite(clientTs) || Math.abs(now - clientTs) > 60 * 1000) return block(res, headers, 401, "FW_EXPIRED_TOKEN", "安全憑證已過期");

  const expectedSig = crypto.createHash("sha256").update(`${SECRET_KEY}:${clientTs}:${req.url}`).digest("hex").slice(0, 16);
  if (clientKey !== "TEL_CLIENT_V1" || clientSig !== expectedSig) return block(res, headers, 403, "FW_INVALID_SIGNATURE", "安全簽章驗證失敗，拒絕存取");

  const decodedUrl = decodeURIComponent(req.url || "");
  if (decodedUrl.length > 512 || MALICIOUS_PATTERN.test(decodedUrl)) return block(res, headers, 400, "FW_MALICIOUS_PAYLOAD", "偵測到異常或潛在危險的查詢參數");

  return true;
}

module.exports = { inspectRequest };
