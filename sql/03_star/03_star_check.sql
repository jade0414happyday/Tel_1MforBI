-- sql/01_schema/01_sinopac_raw_and_labels.sql
/* =========================================================
   tel_bi | SinoPac | SET.0 ~ SET.2
   ?格?嚗?   1) Workbench ?舀畾菔?摰?   2) SinoPac_raw_a ????   3) sinopac_txn_labels ??left join
   ========================================================= */

-- =========================================================
-- SET.0 database
-- =========================================================
CREATE DATABASE IF NOT EXISTS tel_bi
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE tel_bi;

-- =========================================================
-- SET.1 raw table (re-runnable)
-- =========================================================
DROP TABLE IF EXISTS sinopac_txn_labels;
DROP TABLE IF EXISTS sinopac_raw_a;
CREATE TABLE SinoPac_raw_a (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_book CHAR(1) NOT NULL DEFAULT 'A',
  txn_date DATE NOT NULL,
  summary VARCHAR(255) NOT NULL,
  deposit_amount DECIMAL(12,2) NULL,
  withdraw_amount DECIMAL(12,2) NULL,
  balance DECIMAL(14,3) NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sinopac_raw_a_date (txn_date),
  KEY idx_sinopac_raw_a_book_date (account_book, txn_date)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

-- ??DELETE ?誨 TRUNCATE嚗??甈?甈?/憭??銝?曆??舫?????DELETE FROM SinoPac_raw_a;

-- SAMPLE_DATA_DISABLED: broken/garbled seed rows caused SQL 1064.
-- Load raw data via your import pipeline, not via hardcoded VALUES.-- =========================================================
-- SET.2 labels (re-runnable)
-- 閮剛?嚗?蝑?txn ?芣?銝蝑?label嚗at1/cat2/memo嚗?-- ?乩?閬?蝑?txn 憭? labels嚗銝駁閮剛?嚗?銝??隤芣?嚗?-- =========================================================
DROP TABLE IF EXISTS sinopac_txn_labels;

CREATE TABLE sinopac_txn_labels (
  txn_id BIGINT UNSIGNED NOT NULL,
  cat1 VARCHAR(50) NULL,
  cat2 VARCHAR(50) NULL,
  memo VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (txn_id),
  CONSTRAINT fk_sinopac_txn_labels_txn_id
    FOREIGN KEY (txn_id) REFERENCES SinoPac_raw_a(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
/*撽?亥岷*/
USE tel_bi;

SELECT COUNT(*) AS raw_cnt FROM SinoPac_raw_a;

SELECT COUNT(*) AS label_cnt FROM sinopac_txn_labels;

-- left join ?府銝?撠?raw 蝑
SELECT
  COUNT(*) AS joined_cnt,
  SUM(l.txn_id IS NULL) AS no_label_cnt
FROM SinoPac_raw_a a
LEFT JOIN sinopac_txn_labels l
  ON l.txn_id = a.id;

-- 撽憭摮
SHOW CREATE TABLE sinopac_txn_labels;
