# Storefront read model

How the shop reads the BANESTA ERP. The queries are in `02-read-model.sql`, verified against the local copy. Numbers below are from that copy (Sep 2024, 2,747 articles); production today has 3,222, so expect the shape to hold and the counts to grow.

## Where each field comes from

| Shop field                    | Source                                       | Notes                                                                                     |
| ----------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `id`                          | `ARTIKLI.ID_ARTIKAL`                         | `numeric(18,0)`, values in the low thousands, safe as a JS number                         |
| `name`                        | `ARTIKLI.NAZIV_ARTIKAL`                      | all-caps Cyrillic, whitespace collapsed by the query                                      |
| `categoryId` / `categoryName` | `ARTIKLI.ID_GRUPA` → `STATUS_GRUPA_ARTIKAL`  | the real taxonomy, see below                                                              |
| `brandId` / `brandName`       | `ARTIKLI.ID_PROIZVODITEL` → `PROIZVODITELI`  | 29 brands have priced articles, only 17 have anything in stock                            |
| `price`                       | `ARTIKLI.CENA_SO_DDV`                        | gross, what the customer pays                                                             |
| `priceExclVat`                | `ARTIKLI.CENA_BEZ_DDV`                       |                                                                                           |
| `vatRate`                     | `ARTIKLI.DDV_PROC`                           | 18% on 2,561 articles, 5% on 186                                                          |
| `unit`                        | `ARTIKLI.ED_MERA`                            | normalised by the query                                                                   |
| `inStock`                     | `ARTIKLI.SALDO > 0`                          | 1,410 of 2,747                                                                            |
| `stockQty`                    | `ARTIKLI.SALDO`                              |                                                                                           |
| `catalogNumber`               | `ARTIKLI.KATALOSKI_BROJ`                     | filled on 2,555; mostly numeric codes, some free text like `hanter alat`                  |
| `barcode`                     | `ARTIKLI.BARKOD`                             | empty in this copy; production grew `PREFRLIBARKOD` in Nov 2025, check it when we refresh |
| `countryOfOrigin`             | `ARTIKLI.ID_ZEMJA_POTEKLO` → `ZEMJA_POTEKLO` | GRCIJA 2,562, SRBIJA 97, MAKEDONIJA 88                                                    |

## Traps worth knowing

`KATEGORIJA_NA_PRODUKTI` looks like the category table and is not. Five rows, every `OPIS` NULL, referenced by four articles out of 2,747. The real taxonomy is `STATUS_GRUPA_ARTIKAL` joined on `ID_GRUPA`, which is filled on 2,742.

`PROD_CENA` is zero on every row. `CENA_SO_DDV` is the price.

`ARTIKLI_lager` is not a stock table despite the name. Its `SALDO` goes negative. Stock is `ARTIKLI.SALDO`, a single global figure, so the shop cannot say what is in `PRODAVNICA` versus `MAGACIN` from this table alone; per-warehouse balances would have to be derived from the `ANALITIKI_MAG_*` movement tables.

`ED_MERA` is written six ways across two scripts: `KOM` 2,010, `КОМ.` 295, `КОМ` 49, `KOM.` 13, `M` 141, `М.` 22, plus `KG` and 189 NULLs. The query folds these to `ком`, `м`, `кг`.

1,835 of 2,747 names carry runs of double spaces. Every name is uppercase, and 51 run past 60 characters, so card layouts need to cope with long all-caps Cyrillic.

## What the ERP does not have

No descriptions. No images. `MODEL` and `KOD` are empty on all 2,747 rows, and no column anywhere in the 90 tables holds binary or descriptive content. The demo shop showed a description, a specifications block and a photo per product; none of that can come from their database.

That content has to live in a store we own, keyed by `ID_ARTIKAL`. It is the single biggest open item in the build, and it is a content problem before it is a technical one: somebody has to produce roughly 1,400 descriptions and photos for the in-stock range, or we ship a catalogue of bare names.

## The category problem

145 groups carry priced products (144 after the junk one is dropped), and they are flat: `STATUS_GRUPA_ARTIKAL` has no parent column. The distribution is lopsided.

| Group size | Groups | Products |
| ---------- | ------ | -------- |
| 50+        | 13     | 1,503    |
| 11-50      | 35     | 911      |
| 4-10       | 34     | 213      |
| 2-3        | 30     | 69       |
| 1          | 33     | 33       |

So 13 groups hold 55% of the catalogue while 63 groups hold three products or fewer. A storefront nav cannot be a flat list of 145 entries, and the names are inconsistent too: mostly Cyrillic, but `BRZI SPOJKI`, `FAZONSKI-METALNI DELOVI` and `KOMPLET KIT ZA NAVODNUVAWE` are Latin, two start with a stray `1 `, and group 137 is literally named `1` and holds 75 products. The query drops that one.

We need a curated mapping from their 145 groups to a handful of top-level sections. That mapping is ours, not theirs, and it belongs beside the descriptions and images.

## The shape the API returns

```ts
type Product = {
  id: number;
  name: string;
  categoryId: number | null;
  categoryName: string | null;
  brandId: number | null;
  brandName: string | null;
  price: number; // gross, denari
  priceExclVat: number;
  vatRate: number; // 18 or 5
  unit: string | null; // ком | м | кг
  inStock: boolean;
  stockQty: number;
  catalogNumber: string | null;
  barcode: string | null;
  countryOfOrigin: string | null;
};
```

`src/types/Product.ts` still holds the demo shape, with `description`, `image` and `specifications`. Leave it until the API is wired, then split it: this type for what the ERP owns, a separate one for the content we add.

## Decisions still open

Whether out-of-stock articles appear at all. The query defaults to in-stock only, which is 1,410 of 2,731 priced articles; showing everything means two thirds of the catalogue reads as unavailable.

Whether prices are live from the ERP on every request or cached. Their server is on a local network at their site, so the shop cannot reach it the way our laptop cannot; this decides whether we sync into our own database or proxy.

Whether the shop writes anything back. Nothing in this read model does, and orders currently have nowhere to go: `FAKTURA` is their invoicing and should not be written by a website without their say-so.
