// The parts of the image handling a browser may import: no database, so nothing here pulls pg
// and its node built-ins into the client bundle.
export type ProductImage = {
  id: number;
  productId: number;
  url: string;
  alt: string | null;
  sortOrder: number;
};

// WebP only on the way in. The browser converts whatever was picked before it uploads, so one
// format reaches storage and the shop never has to reason about which it is serving.
export const UPLOAD_CONTENT_TYPE = 'image/webp';

// The browser resizes to roughly a hundred kilobytes before uploading, so nothing legitimate comes
// close to this. It is a backstop against a client that skipped that step, and it also keeps the
// request under Vercel's 4.5 MB function body limit, which would otherwise fail less clearly.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// How wide an image is stored. Their own site uses 1000x1000 product shots, and at WebP quality 80
// that lands near a hundred kilobytes, which is small enough to serve a grid of them unresized.
export const MAX_IMAGE_WIDTH = 1000;

export function imagePathname(productId: number, now = new Date()): string {
  return `products/${productId}/${now.getTime()}.webp`;
}

export function rejectUpload(size: number, type: string): string | null {
  if (type !== UPLOAD_CONTENT_TYPE) return `Се прифаќа само ${UPLOAD_CONTENT_TYPE}`;
  if (size <= 0) return 'Празна датотека';
  if (size > MAX_IMAGE_BYTES) return `Сликата е преголема (${Math.round(size / 1024)} KB)`;
  return null;
}
