const mysql = require("mysql2/promise");

async function run() {

  const conn = await mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "Root@1234!",
    database: "tel_bi"
  });

  const rows = [
    ["2024-01-01","CSV_TEST",1000,null,1000],
    ["2024-01-02","CSV_TEST",null,200,800]
  ];

  for (const r of rows) {

    await conn.execute(
      `INSERT INTO sinopac_raw_a
      (account_book, txn_date, summary, deposit_amount, withdraw_amount, balance, note)
      VALUES (?,?,?,?,?,?,?)`,
      [
        "A",
        r[0],
        r[1],
        r[2],
        r[3],
        r[4],
        "CSV_IMPORT"
      ]
    );

  }

  console.log("import complete");

  await conn.end();
}

run();