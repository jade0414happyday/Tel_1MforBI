SELECT COUNT(*) AS row_count FROM fact_txn;

SELECT SUM(amount) AS net_cashflow FROM fact_txn;

SELECT
  txn_id,
  balance,
  SUM(amount) OVER (ORDER BY txn_id) AS running_amount
FROM fact_txn;