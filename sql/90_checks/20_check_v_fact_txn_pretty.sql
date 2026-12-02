-- sql/90_checks/20_check_v_fact_txn_pretty.sql
-- SELECT-only gate check for v_fact_txn_pretty
USE tel_bi;

SELECT 'check' AS k, 'v_fact_txn_pretty' AS v;

SHOW FULL TABLES LIKE 'v_fact_txn_pretty';
SHOW COLUMNS FROM v_fact_txn_pretty;

SELECT 'row_cnt' AS k, COUNT(*) AS v FROM v_fact_txn_pretty;

-- sample (read-only)
SELECT * FROM v_fact_txn_pretty LIMIT 5;

-- schema sanity (read-only)
SELECT 'col_cnt' AS k, COUNT(*) AS v
FROM information_schema.columns
WHERE table_schema = DATABASE()
  AND table_name   = 'v_fact_txn_pretty';
