'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import type { Product } from '@/lib/types';

const BUTTON =
  'mt-2 block w-full rounded-md bg-primary-500 px-3 py-2 text-center text-sm font-medium text-white transition hover:bg-primary-600';

export function AddToRequest({ product, signedIn }: { product: Product; signedIn: boolean }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  // Sending a request needs an account, so there is nothing to gain from letting a signed-out
  // visitor fill a basket the server will refuse. Say what the button does instead of adding and
  // asking for a sign-in afterwards, and come back to this product once they are in.
  if (!signedIn) {
    return (
      <Link
        href={`/najava?next=${encodeURIComponent(`/proizvod/${product.id}`)}`}
        className={BUTTON}
      >
        Најави се за барање
      </Link>
    );
  }

  // Out of stock is not a block: the shop confirms each request by hand and can order the article
  // in. It only changes what the button says.
  return (
    <button
      type="button"
      onClick={() => {
        add({
          productId: product.id,
          name: product.name,
          unit: product.unit,
          price: product.price
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
      className={BUTTON}
    >
      {added ? 'Додадено ✓' : 'Додај во барање'}
    </button>
  );
}
