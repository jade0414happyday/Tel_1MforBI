-- sql/00_run_all.sql
-- single entrypoint
-- updated on 2026-02-18
-- change: fix garbled section headers + reorder SOURCE by dependency (upstream -> downstream)
-- modified on 2026-02-21: enforce tel_bi default charset/collation; add DATABASE() to guard select

CREATE DATABASE IF NOT EXISTS tel_bi;
ALTER DATABASE tel_bi CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE tel_bi;

-- session charset guard (Workbench / mysql client)
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- optional: hard-guard for troubleshooting
SELECT
  DATABASE()                  AS db,
  @@character_set_client      AS cs_client,
  @@character_set_connection  AS cs_conn,
  @@character_set_results     AS cs_results,
  @@collation_connection      AS col_conn;

-- 02_views: raw -> pretty views (depends on raw tables existing)
SOURCE sql/02_views/02_viewcore.sql;

-- 03_star: pretty -> star tables (dims/facts)
SOURCE sql/03_star/03_star_main.sql;

-- 02_views: API contract views (depends on star tables)
SOURCE sql/02_views/02_api_contract.sql;

-- 03_star: star checks (SELECT-only)
SOURCE sql/03_star/03_star_check.sql;

-- 04_checks: check tools (SELECT-only)
SOURCE sql/04_checks/04_check_tools_all.sql;

-- 90_checks: gate checks (SELECT-only)
SOURCE sql/90_checks/20_check_v_fact_txn_pretty.sql;



