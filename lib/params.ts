// A dynamic route segment is whatever the URL carried: /proizvod/abc and /proizvod/1e99 reach the
// page as readily as /proizvod/12. Number() turns the first into NaN and the second into 1e99, and
// Postgres rejects both, which surfaces to the visitor as a 500 for what is only a bad URL.
// Anything that is not a plain positive integer is simply not an id this shop has.
export function parseId(raw: string): number | null {
  if (!/^[1-9]\d{0,14}$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}
