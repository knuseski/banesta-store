import Link from 'next/link';
import { formatDen } from '@/lib/format';
import type { Product } from '@/lib/types';
import { AddToRequest } from './AddToRequest';

// A server component: no JavaScript ships for it, and the markup is in the HTML for search engines.
// Only the button inside it is interactive.
export function ProductCard({
  product,
  isAdmin = false,
  signedIn = false
}: {
  product: Product;
  isAdmin?: boolean;
  signedIn?: boolean;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/proizvod/${product.id}`} className="block">
        <div className="flex h-40 items-center justify-center bg-gray-100 text-gray-400">
          {product.primaryImage ? (
            // Their ERP holds no images, so this is almost always the placeholder below.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.primaryImage}
              alt={product.name}
              className="h-40 w-full object-cover"
            />
          ) : (
            <span className="text-xs">Нема слика</span>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link
          href={`/proizvod/${product.id}`}
          className="font-semibold leading-snug hover:underline"
        >
          {product.name}
        </Link>
        <p className="text-sm text-gray-500">
          {[product.brandName, product.categoryName].filter(Boolean).join(' · ') || '—'}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-xl font-bold text-primary-700">{formatDen(product.price)} ден</span>
          {product.inStock ? (
            <span className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
              Достапно
            </span>
          ) : (
            <span className="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
              По нарачка
            </span>
          )}
        </div>
        {isAdmin || !signedIn ? (
          // An admin does not shop, and a signed-out visitor cannot send a request, so neither is
          // offered a basket. The card sends them to the product instead, and it is the product
          // page that asks a visitor to sign in.
          <Link
            href={`/proizvod/${product.id}`}
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Види детали
          </Link>
        ) : (
          <AddToRequest product={product} signedIn={signedIn} />
        )}
      </div>
    </article>
  );
}
