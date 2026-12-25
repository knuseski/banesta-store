/* Banesta - full database inventory. Read-only, safe to run on production.
   Open in SSMS, pick the right database in the dropdown (or edit the USE below), press F5.
   You get 7 result grids. Right-click any grid -> "Save Results As..." -> CSV to bring it back.
   Postgres equivalents, for orientation: sys.* here is pg_catalog there; information_schema works in both; sp_help 'dbo.MyTable' is roughly \d mytable.
   Needs db_owner or VIEW DATABASE STATE for the row counts in sections 2 and 7. If those two error with a permission message, swap sys.dm_db_partition_stats for the sys.partitions version noted beside each. */

-- USE [TheirDatabaseName];
SET NOCOUNT ON;

/* 1. Where are we, how big is it */
SELECT
    DB_NAME()                                                   AS database_name,
    SERVERPROPERTY('ProductVersion')                            AS sql_version,
    SERVERPROPERTY('Edition')                                   AS edition,
    DATABASEPROPERTYEX(DB_NAME(), 'Collation')                  AS collation,
    CAST(SUM(CASE WHEN type = 0 THEN size END) * 8.0 / 1024 AS DECIMAL(12,2)) AS data_mb,
    CAST(SUM(CASE WHEN type = 1 THEN size END) * 8.0 / 1024 AS DECIMAL(12,2)) AS log_mb
FROM sys.database_files;

/* 2. Every table, biggest first. This is your \dt */
SELECT
    s.name                                                      AS [schema],
    t.name                                                      AS [table],
    SUM(p.row_count)                                            AS [rows],
    CAST(SUM(p.reserved_page_count) * 8.0 / 1024 AS DECIMAL(12,2)) AS size_mb,
    t.create_date,
    t.modify_date
FROM sys.tables t
JOIN sys.schemas s              ON s.schema_id = t.schema_id
JOIN sys.dm_db_partition_stats p ON p.object_id = t.object_id AND p.index_id IN (0, 1)  -- no VIEW DATABASE STATE? use: JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0,1), and SUM(p.[rows]) with no size_mb
GROUP BY s.name, t.name, t.create_date, t.modify_date
ORDER BY SUM(p.row_count) DESC;

/* 3. Every column of every table */
SELECT
    s.name                                                      AS [schema],
    t.name                                                      AS [table],
    c.column_id                                                 AS ord,
    c.name                                                      AS [column],
    ty.name                                                     AS data_type,
    CASE
        WHEN ty.name IN ('varchar','char','varbinary','binary')  THEN CASE WHEN c.max_length = -1 THEN 'max' ELSE CAST(c.max_length AS VARCHAR(10)) END
        WHEN ty.name IN ('nvarchar','nchar')                     THEN CASE WHEN c.max_length = -1 THEN 'max' ELSE CAST(c.max_length / 2 AS VARCHAR(10)) END
        WHEN ty.name IN ('decimal','numeric')                    THEN CAST(c.precision AS VARCHAR(10)) + ',' + CAST(c.scale AS VARCHAR(10))
        ELSE ''
    END                                                         AS len_prec,
    c.is_nullable,
    c.is_identity,
    c.is_computed,
    OBJECT_DEFINITION(c.default_object_id)                      AS default_value
FROM sys.columns c
JOIN sys.tables t  ON t.object_id = c.object_id
JOIN sys.schemas s ON s.schema_id = t.schema_id
JOIN sys.types ty  ON ty.user_type_id = c.user_type_id
ORDER BY s.name, t.name, c.column_id;

/* 4. Primary keys */
SELECT
    s.name                                                      AS [schema],
    t.name                                                      AS [table],
    i.name                                                      AS pk_name,
    ic.key_ordinal                                              AS ord,
    c.name                                                      AS [column]
FROM sys.indexes i
JOIN sys.tables t        ON t.object_id = i.object_id
JOIN sys.schemas s       ON s.schema_id = t.schema_id
JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
JOIN sys.columns c       ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE i.is_primary_key = 1
ORDER BY s.name, t.name, ic.key_ordinal;

/* 5. Foreign keys - this is what tells us how their model actually hangs together */
SELECT
    fk.name                                                     AS fk_name,
    ps.name + '.' + pt.name                                     AS from_table,
    pc.name                                                     AS from_column,
    rs.name + '.' + rt.name                                     AS to_table,
    rc.name                                                     AS to_column
FROM sys.foreign_keys fk
JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
JOIN sys.tables pt   ON pt.object_id = fkc.parent_object_id
JOIN sys.schemas ps  ON ps.schema_id = pt.schema_id
JOIN sys.columns pc  ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
JOIN sys.tables rt   ON rt.object_id = fkc.referenced_object_id
JOIN sys.schemas rs  ON rs.schema_id = rt.schema_id
JOIN sys.columns rc  ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
ORDER BY from_table, fk.name;

/* 6. Views, procedures and functions - the desktop app's business logic probably lives in here */
SELECT
    s.name                                                      AS [schema],
    o.name                                                      AS [object],
    o.type_desc                                                 AS [type],
    o.create_date,
    o.modify_date
FROM sys.objects o
JOIN sys.schemas s ON s.schema_id = o.schema_id
WHERE o.type IN ('V', 'P', 'FN', 'IF', 'TF', 'TR')
ORDER BY o.type_desc, s.name, o.name;

/* 7. Shortcut: tables and columns whose name smells like catalogue, stock or pricing.
      Covers English and the local naming an MK/RS desktop ERP tends to use. */
WITH hits AS (
    SELECT s.name AS [schema], t.name AS [table], NULL AS [column], 'table name' AS matched_on
    FROM sys.tables t
    JOIN sys.schemas s ON s.schema_id = t.schema_id
    WHERE t.name LIKE '%product%' OR t.name LIKE '%item%'     OR t.name LIKE '%article%'  OR t.name LIKE '%artikl%'
       OR t.name LIKE '%roba%'    OR t.name LIKE '%proizvod%' OR t.name LIKE '%stock%'    OR t.name LIKE '%lager%'
       OR t.name LIKE '%zalih%'   OR t.name LIKE '%inventor%' OR t.name LIKE '%magacin%'  OR t.name LIKE '%sklad%'
       OR t.name LIKE '%warehous%' OR t.name LIKE '%price%'   OR t.name LIKE '%cena%'     OR t.name LIKE '%cenovnik%'
       OR t.name LIKE '%categor%' OR t.name LIKE '%kategor%'  OR t.name LIKE '%grupa%'    OR t.name LIKE '%brand%'
       OR t.name LIKE '%proizvoditel%' OR t.name LIKE '%supplier%' OR t.name LIKE '%dobavuvac%' OR t.name LIKE '%partner%'
       OR t.name LIKE '%unit%'    OR t.name LIKE '%merka%'    OR t.name LIKE '%barcode%'  OR t.name LIKE '%barkod%'
       OR t.name LIKE '%image%'   OR t.name LIKE '%slika%'    OR t.name LIKE '%foto%'
    UNION ALL
    SELECT s.name, t.name, c.name, 'column name'
    FROM sys.columns c
    JOIN sys.tables t  ON t.object_id = c.object_id
    JOIN sys.schemas s ON s.schema_id = t.schema_id
    WHERE c.name LIKE '%barcode%' OR c.name LIKE '%barkod%'   OR c.name LIKE '%sifra%'   OR c.name LIKE '%sku%'
       OR c.name LIKE '%cena%'    OR c.name LIKE '%price%'    OR c.name LIKE '%zalih%'   OR c.name LIKE '%lager%'
       OR c.name LIKE '%kolicin%' OR c.name LIKE '%quantity%' OR c.name LIKE '%ddv%'     OR c.name LIKE '%vat%'
)
SELECT h.[schema], h.[table], h.[column], h.matched_on, r.[rows]
FROM hits h
LEFT JOIN (
    SELECT s.name AS sname, t.name AS tname, SUM(p.row_count) AS [rows]
    FROM sys.tables t
    JOIN sys.schemas s               ON s.schema_id = t.schema_id
    JOIN sys.dm_db_partition_stats p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
    GROUP BY s.name, t.name
) r ON r.sname = h.[schema] AND r.tname = h.[table]
ORDER BY r.[rows] DESC, h.[table], h.[column];
