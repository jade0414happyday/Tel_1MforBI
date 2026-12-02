/* eslint-env node */

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mysql = require("mysql2/promise");

process.on("unhandledRejection", (e) => {
  console.error("unhandledRejection", e && e.message ? e.message : e);
  process.exit(1);
});

async function main() {
  console.log("db_ping_start");

  const conn = await mysql.createConnection({
    host: process.env.TEL_DB_HOST || "127.0.0.1",
    port: Number(process.env.TEL_DB_PORT || 3306),
    user: process.env.TEL_DB_USER || "root",
    password: process.env.TEL_DB_PASS || "",
    database: process.env.TEL_DB_NAME || "tel_bi",
  });

  const [r1] = await conn.query("SELECT 1 AS ok");
  const [r2] = await conn.query("SELECT VERSION() AS v, CURRENT_USER() AS u");

  const out = { ok: r1[0].ok, v: r2[0].v, u: r2[0].u };
  console.log(JSON.stringify(out));

  await conn.end();
}

main().catch((e) => {
  console.error("db_ping_failed", e.message);
  process.exit(1);
});
