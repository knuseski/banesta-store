'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import type { Brand, Category } from '@/lib/types'

export function CatalogueFilters({ categories, brands }: { categories: Category[]; brands: Brand[] }) {
    const router = useRouter()
    const params = useSearchParams()
    const currentQuery = params.get('q') ?? ''

    function apply(changes: Record<string, string | null>) {
        const next = new URLSearchParams(params.toString())
        for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === '') next.delete(key)
            else next.set(key, value)
        }
        // Any filter change starts again from page one; staying on page 9 of a new result set
        // usually lands on nothing.
        next.delete('page')
        router.push(`/?${next.toString()}`)
    }

    const selectClass =
        'h-11 rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-primary-400'

    return (
        <div className="mb-6 rounded-lg bg-white p-4 shadow-sm">
            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    apply({ q: String(new FormData(e.currentTarget).get('q') ?? '') })
                }}
                className="flex flex-col gap-3 md:flex-row"
            >
                {/* Uncontrolled, with the URL as the single source of truth. The key resets the box
                    when the query changes through navigation, so no effect has to sync it. */}
                <input
                    key={currentQuery}
                    name="q"
                    defaultValue={currentQuery}
                    placeholder="Пребарај по име, бренд или каталошки број…"
                    className="h-11 flex-1 rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-primary-400"
                />
                <select
                    value={params.get('category') ?? ''}
                    onChange={(e) => apply({ category: e.target.value })}
                    className={selectClass}
                >
                    <option value="">Сите категории</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name} ({c.productCount})
                        </option>
                    ))}
                </select>
                <select
                    value={params.get('brand') ?? ''}
                    onChange={(e) => apply({ brand: e.target.value })}
                    className={selectClass}
                >
                    <option value="">Сите брендови</option>
                    {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name} ({b.productCount})
                        </option>
                    ))}
                </select>
                <label className="flex h-11 cursor-pointer items-center gap-2 rounded-md border border-gray-300 bg-white px-3 text-sm">
                    <input
                        type="checkbox"
                        checked={params.get('inStock') === '1'}
                        onChange={(e) => apply({ inStock: e.target.checked ? '1' : null })}
                    />
                    Само достапни
                </label>
                <button
                    type="submit"
                    className="h-11 rounded-md bg-primary-500 px-5 text-sm font-medium text-white hover:bg-primary-600"
                >
                    Пребарај
                </button>
            </form>
        </div>
    )
}
