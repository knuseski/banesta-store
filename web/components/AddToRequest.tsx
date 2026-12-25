'use client'

import { useState } from 'react'
import { useCart } from '@/lib/cart'
import type { Product } from '@/lib/types'

export function AddToRequest({ product }: { product: Product }) {
    const { add } = useCart()
    const [added, setAdded] = useState(false)

    // Out of stock is not a block: the shop confirms each request by hand and can order the article
    // in. It only changes what the button says.
    return (
        <button
            type="button"
            onClick={() => {
                add({ productId: product.id, name: product.name, unit: product.unit, price: product.price })
                setAdded(true)
                setTimeout(() => setAdded(false), 1500)
            }}
            className="mt-2 w-full rounded-md bg-primary-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-primary-600"
        >
            {added ? 'Додадено ✓' : 'Додај во барање'}
        </button>
    )
}
