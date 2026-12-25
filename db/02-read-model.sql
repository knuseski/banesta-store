/* Storefront read model over the BANESTA ERP. Read-only.
   These are the queries the shop's API runs. Nothing here creates objects in the client's database: the view at the bottom is for our local copy only, so we can poke at it in a client.
   Mapping decisions and what is missing are in READ-MODEL.md. */

/* Shared normalisations, applied everywhere a product surfaces.
   name     NAZIV_ARTIKAL is ALL CAPS and 1835 of 2747 rows carry runs of double spaces, so collapse whitespace. Casing is left alone; do it in CSS if the design wants it.
   unit     ED_MERA is written six ways across Latin and Cyrillic (KOM, KOM., КОМ, КОМ., M, М.) plus 189 NULLs.
   price    CENA_SO_DDV is the gross consumer price. PROD_CENA is zero on every row; do not use it.
   inStock  ARTIKLI.SALDO is the global figure. ARTIKLI_lager goes negative and is not a stock table. */

/* 1. Categories. STATUS_GRUPA_ARTIKAL is the real taxonomy; KATEGORIJA_NA_PRODUKTI is empty and unused.
      Flat, no parent column, 145 non-empty groups. Group 137 is named "1" and is excluded as junk. */
SELECT
    g.ID_GRUPA_ARTIKAL                                          AS id,
    LTRIM(RTRIM(g.NAZIV_GRUPA))                                 AS name,
    COUNT(a.ID_ARTIKAL)                                         AS productCount
FROM dbo.STATUS_GRUPA_ARTIKAL g
JOIN dbo.ARTIKLI a ON a.ID_GRUPA = g.ID_GRUPA_ARTIKAL AND a.CENA_SO_DDV > 0
WHERE g.NAZIV_GRUPA IS NOT NULL
  AND LEN(LTRIM(RTRIM(g.NAZIV_GRUPA))) > 2
GROUP BY g.ID_GRUPA_ARTIKAL, g.NAZIV_GRUPA
HAVING COUNT(a.ID_ARTIKAL) > 0
ORDER BY name;

/* 2. Brands. */
SELECT
    p.ID_PROIZVODITEL                                           AS id,
    LTRIM(RTRIM(p.NAZIV))                                       AS name,
    COUNT(a.ID_ARTIKAL)                                         AS productCount
FROM dbo.PROIZVODITELI p
JOIN dbo.ARTIKLI a ON a.ID_PROIZVODITEL = p.ID_PROIZVODITEL AND a.CENA_SO_DDV > 0
GROUP BY p.ID_PROIZVODITEL, p.NAZIV
HAVING COUNT(a.ID_ARTIKAL) > 0
ORDER BY productCount DESC;

/* 3. Product list. The four filters are all optional: pass NULL to skip one.
      @inStockOnly = 1 is the sane default for a storefront; without it two thirds of the catalogue shows as unavailable. */
DECLARE @search      NVARCHAR(100) = NULL;
DECLARE @categoryId  NUMERIC(18,0) = NULL;
DECLARE @brandId     NUMERIC(18,0) = NULL;
DECLARE @inStockOnly BIT           = 1;
DECLARE @offset      INT           = 0;
DECLARE @limit       INT           = 24;

SELECT
    a.ID_ARTIKAL                                                AS id,
    REPLACE(REPLACE(REPLACE(LTRIM(RTRIM(a.NAZIV_ARTIKAL)), ' ', '<>'), '><', ''), '<>', ' ') AS name,
    a.ID_GRUPA                                                  AS categoryId,
    LTRIM(RTRIM(g.NAZIV_GRUPA))                                 AS categoryName,
    a.ID_PROIZVODITEL                                           AS brandId,
    LTRIM(RTRIM(p.NAZIV))                                       AS brandName,
    CAST(a.CENA_SO_DDV  AS DECIMAL(18,2))                       AS price,
    CAST(a.CENA_BEZ_DDV AS DECIMAL(18,4))                       AS priceExclVat,
    CAST(a.DDV_PROC     AS DECIMAL(5,2))                        AS vatRate,
    CASE UPPER(LTRIM(RTRIM(a.ED_MERA)))
        WHEN 'KOM' THEN N'ком' WHEN 'KOM.' THEN N'ком'
        WHEN N'КОМ' THEN N'ком' WHEN N'КОМ.' THEN N'ком'
        WHEN 'M'   THEN N'м'   WHEN 'M.'   THEN N'м'
        WHEN N'М'  THEN N'м'   WHEN N'М.'  THEN N'м'
        WHEN 'KG'  THEN N'кг'  WHEN N'КГ'  THEN N'кг'
        ELSE NULLIF(LTRIM(RTRIM(a.ED_MERA)), '')
    END                                                         AS unit,
    CAST(CASE WHEN a.SALDO > 0 THEN 1 ELSE 0 END AS BIT)        AS inStock,
    CAST(a.SALDO AS DECIMAL(18,2))                              AS stockQty,
    NULLIF(LTRIM(RTRIM(a.KATALOSKI_BROJ)), '')                  AS catalogNumber,
    NULLIF(LTRIM(RTRIM(a.BARKOD)), '')                          AS barcode,
    LTRIM(RTRIM(z.NAZIV))                                       AS countryOfOrigin
FROM dbo.ARTIKLI a
LEFT JOIN dbo.STATUS_GRUPA_ARTIKAL g ON g.ID_GRUPA_ARTIKAL = a.ID_GRUPA
LEFT JOIN dbo.PROIZVODITELI       p ON p.ID_PROIZVODITEL  = a.ID_PROIZVODITEL
LEFT JOIN dbo.ZEMJA_POTEKLO       z ON z.ID_ZEMJA_POTEKLO = a.ID_ZEMJA_POTEKLO
WHERE a.CENA_SO_DDV > 0
  AND (@inStockOnly = 0 OR a.SALDO > 0)
  AND (@categoryId IS NULL OR a.ID_GRUPA        = @categoryId)
  AND (@brandId    IS NULL OR a.ID_PROIZVODITEL = @brandId)
  AND (@search     IS NULL OR a.NAZIV_ARTIKAL LIKE '%' + @search + '%' OR a.KATALOSKI_BROJ LIKE '%' + @search + '%')
ORDER BY a.NAZIV_ARTIKAL
OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;

/* 4. A convenience view, for our local copy only. Never run this against their production database. */
IF OBJECT_ID('dbo.vShopProduct') IS NOT NULL DROP VIEW dbo.vShopProduct;
GO
CREATE VIEW dbo.vShopProduct AS
SELECT
    a.ID_ARTIKAL                                                AS id,
    REPLACE(REPLACE(REPLACE(LTRIM(RTRIM(a.NAZIV_ARTIKAL)), ' ', '<>'), '><', ''), '<>', ' ') AS name,
    a.ID_GRUPA                                                  AS categoryId,
    LTRIM(RTRIM(g.NAZIV_GRUPA))                                 AS categoryName,
    a.ID_PROIZVODITEL                                           AS brandId,
    LTRIM(RTRIM(p.NAZIV))                                       AS brandName,
    CAST(a.CENA_SO_DDV AS DECIMAL(18,2))                        AS price,
    CAST(a.DDV_PROC    AS DECIMAL(5,2))                         AS vatRate,
    CAST(CASE WHEN a.SALDO > 0 THEN 1 ELSE 0 END AS BIT)        AS inStock,
    CAST(a.SALDO AS DECIMAL(18,2))                              AS stockQty,
    NULLIF(LTRIM(RTRIM(a.KATALOSKI_BROJ)), '')                  AS catalogNumber
FROM dbo.ARTIKLI a
LEFT JOIN dbo.STATUS_GRUPA_ARTIKAL g ON g.ID_GRUPA_ARTIKAL = a.ID_GRUPA
LEFT JOIN dbo.PROIZVODITELI       p ON p.ID_PROIZVODITEL  = a.ID_PROIZVODITEL
WHERE a.CENA_SO_DDV > 0;
GO
