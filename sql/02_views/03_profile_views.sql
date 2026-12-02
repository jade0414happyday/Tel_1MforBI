USE tel_bi;

DROP VIEW IF EXISTS v_txn_enriched;
DROP VIEW IF EXISTS v_monthly_summary;
DROP VIEW IF EXISTS v_missing_months;
DROP VIEW IF EXISTS v_behavior_flags;

CREATE VIEW v_txn_enriched AS
SELECT
  f.txn_id,
  a.bank_name,
  a.account_book AS book,
  CASE
    WHEN a.bank_name = 'SinoPac' THEN 'SinoPac'
    ELSE a.bank_name
  END AS bank_code,
  f.txn_date,
  DATE_FORMAT(f.txn_date, '%Y-%m') AS month,
  f.amount,
  f.summary_raw,
  f.deposit_raw,
  f.withdraw_raw,
  f.balance,
  f.flag_missing_amount,
  ch.channel_name,
  m.merchant_name,
  c1.category_name AS category1,
  c2.category_name AS category2
FROM fact_txn f
JOIN dim_account a
  ON a.account_id = f.account_id
LEFT JOIN dim_channel ch
  ON ch.channel_id = f.channel_id
LEFT JOIN dim_merchant m
  ON m.merchant_id = f.merchant_id
LEFT JOIN dim_category c2
  ON c2.category_id = f.category_id
 AND c2.level = 2
LEFT JOIN dim_category c1
  ON c1.category_id = COALESCE(c2.parent_category_id, f.category_id)
 AND c1.level = 1;

CREATE VIEW v_monthly_summary AS
SELECT
  book,
  bank_code,
  month,
  SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) AS inflow,
  SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END) AS outflow,
  SUM(amount) AS net,
  COUNT(*) AS txn_count,
  SUM(flag_missing_amount) AS missing_amount_txn_count
FROM v_txn_enriched
GROUP BY
  book,
  bank_code,
  month;

CREATE VIEW v_missing_months AS
WITH RECURSIVE month_seq AS (
  SELECT DATE_FORMAT(MIN(txn_date), '%Y-%m-01') AS month_start
  FROM fact_txn
  UNION ALL
  SELECT DATE_ADD(month_start, INTERVAL 1 MONTH)
  FROM month_seq
  WHERE month_start < (
    SELECT DATE_FORMAT(MAX(txn_date), '%Y-%m-01')
    FROM fact_txn
  )
),
book_bank AS (
  SELECT DISTINCT
    book,
    bank_code
  FROM v_txn_enriched
),
expected AS (
  SELECT
    bb.book,
    bb.bank_code,
    DATE_FORMAT(ms.month_start, '%Y-%m') AS month
  FROM book_bank bb
  CROSS JOIN month_seq ms
)
SELECT
  e.book,
  e.bank_code,
  e.month,
  CASE WHEN s.month IS NULL THEN 1 ELSE 0 END AS missing_flag
FROM expected e
LEFT JOIN v_monthly_summary s
  ON s.book = e.book
 AND s.bank_code = e.bank_code
 AND s.month = e.month
WHERE s.month IS NULL;

CREATE VIEW v_behavior_flags AS
SELECT
  txn_id,
  txn_date,
  book,
  bank_code,
  merchant_name AS merchant,
  amount,
  category1,
  category2,
  CASE
    WHEN category1 = '投資' OR category2 IN ('股票', '基金', 'ETF', '債券', '證券')
      THEN 'INVESTMENT'
    WHEN summary_raw LIKE '%薪轉%'
      THEN 'SALARY'
    WHEN summary_raw LIKE '%跨行轉入%' OR summary_raw LIKE '%跨行存入%' OR summary_raw LIKE '%轉入%'
      THEN 'TRANSFER_IN'
    WHEN summary_raw LIKE '%轉帳%' OR summary_raw LIKE '%匯出%' OR summary_raw LIKE '%匯款%'
      THEN 'TRANSFER_OUT'
    WHEN amount < 0 AND merchant_name IS NOT NULL AND merchant_name <> 'UNKNOWN'
      THEN 'SPEND'
    WHEN amount > 0
      THEN 'INFLOW_OTHER'
    ELSE 'OTHER'
  END AS flag_code,
  CASE
    WHEN category1 = '投資' OR category2 IN ('股票', '基金', 'ETF', '債券', '證券')
      THEN '投資交易'
    WHEN summary_raw LIKE '%薪轉%'
      THEN '薪資收入'
    WHEN summary_raw LIKE '%跨行轉入%' OR summary_raw LIKE '%跨行存入%' OR summary_raw LIKE '%轉入%'
      THEN '轉入'
    WHEN summary_raw LIKE '%轉帳%' OR summary_raw LIKE '%匯出%' OR summary_raw LIKE '%匯款%'
      THEN '轉出'
    WHEN amount < 0 AND merchant_name IS NOT NULL AND merchant_name <> 'UNKNOWN'
      THEN '一般支出'
    WHEN amount > 0
      THEN '其他流入'
    ELSE '其他'
  END AS flag_label
FROM v_txn_enriched;