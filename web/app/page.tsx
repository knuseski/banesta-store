import { Suspense } from 'react'
import { getBrands, getCategories, listProducts } from '@/lib/catalogue'
import { CatalogueFilters } from '@/components/CatalogueFilters'
import { ProductCard } from '@/components/ProductCard'
import { Pager } from '@/components/Pager'

type SearchParams = Record<string, string | undefined>

// Reading searchParams already makes this page dynamic, so it renders on the server on every
// request: stock and prices are never staler than the last sync, and the catalogue is in the HTML
// for search engines.

function toInt(value: string | undefined): number | undefined {
    const n = Number(value)
    return Number.isFinite(n) && n > 0 ? n : undefined
}

export default async function CataloguePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const params = await searchParams

    const [categories, brands, page] = await Promise.all([
        getCategories(),
        getBrands(),
        listProducts({
            search: params.q,
            categoryId: toInt(params.category),
            brandId: toInt(params.brand),
            inStockOnly: params.inStock === '1',
            page: toInt(params.page) ?? 1,
        }),
    ])

    return (
        <>
            <Suspense fallback={<div className="mb-6 h-20 rounded-lg bg-white shadow-sm" />}>
                <CatalogueFilters categories={categories} brands={brands} />
            </Suspense>

            <p className="mb-4 text-sm text-gray-600">
                {page.total === 0
                    ? 'Нема пронајдени производи'
                    : `Пронајдени ${page.total} производи · страна ${page.page} од ${page.pageCount}`}
            </p>

            {page.items.length === 0 ? (
                <div className="rounded-lg bg-white p-10 text-center text-gray-500 shadow-sm">
                    Обидете се со друг поим или исчистете ги филтрите.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {page.items.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}

            <Pager page={page.page} pageCount={page.pageCount} searchParams={params} />
        </>
    )
}
