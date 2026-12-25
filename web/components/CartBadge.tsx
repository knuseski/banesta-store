'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'

export function CartBadge() {
    const { count, ready } = useCart()
    return (
        <Link
            href="/baranje"
            className="relative rounded-md bg-white/15 px-3 py-2 text-sm font-medium hover:bg-white/25"
        >
            Барање
            {ready && count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-red-500 px-1.5 text-center text-xs font-bold leading-5">
                    {count}
                </span>
            )}
        </Link>
    )
}
