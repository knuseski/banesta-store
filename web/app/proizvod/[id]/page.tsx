import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProduct, getRelatedProducts } from '@/lib/catalogue'
import { formatDen, formatQty } from '@/lib/format'
import { AddToRequest } from '@/components/AddToRequest'
import { ProductCard } from '@/components/ProductCard'

type Params = { id: string }

// The page the search engines actually land on, so the title and description come from the real
// article rather than the site default.
export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
    const { id } = await params
    const product = await getProduct(Number(id))
    if (!product) return { title: 'Производот не е најден' }

    const descriptor = [product.brandName, product.categoryName].filter(Boolean).join(', ')
    return {
        title: `${product.name} — Банеста Палапласт`,
        description:
            product.shortDescription ??
            `${product.name}${descriptor ? ` (${descriptor})` : ''}. Цена ${formatDen(product.price)} ден со ДДВ.`,
    }
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
    const { id } = await params
    const product = await getProduct(Number(id))
    if (!product) notFound()

    const related = await getRelatedProducts(product)

    const spec = (label: string, value: string | null) =>
        value ? (
            <div className="flex justify-between gap-4 border-b border-gray-100 py-2 text-sm last:border-0">
                <dt className="text-gray-500">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
            </div>
        ) : null

    return (
        <>
            <nav className="mb-4 text-sm text-gray-500">
                <Link href="/" className="hover:underline">
                    Производи
                </Link>
                {product.categoryId && (
                    <>
                        {' › '}
                        <Link href={`/?category=${product.categoryId}`} className="hover:underline">
                            {product.categoryName}
                        </Link>
                    </>
                )}
            </nav>

            <div className="grid gap-6 rounded-lg bg-white p-6 shadow-sm lg:grid-cols-2">
                <div className="flex h-72 items-center justify-center rounded-md bg-gray-100 text-gray-400">
                    {product.primaryImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={product.primaryImage}
                            alt={product.name}
                            className="h-72 w-full object-contain"
                        />
                    ) : (
                        <span className="text-sm">Нема слика</span>
                    )}
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <h1 className="text-2xl font-bold leading-snug">{product.name}</h1>
                        <p className="mt-1 text-sm text-gray-500">
                            {[product.brandName, product.categoryName].filter(Boolean).join(' · ') || '—'}
                        </p>
                    </div>

                    <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-bold text-primary-700">
                            {formatDen(product.price)} ден
                        </span>
                        <span className="text-sm text-gray-500">со ДДВ {product.vatRate}%</span>
                    </div>

                    {product.inStock ? (
                        <span className="w-fit rounded bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                            Достапно: {formatQty(product.stockQty, product.unit)}
                        </span>
                    ) : (
                        <span className="w-fit rounded bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">
                            Моментално нема на залиха — побарајте по нарачка
                        </span>
                    )}

                    {product.description && <p className="text-gray-700">{product.description}</p>}

                    <dl className="mt-2">
                        {spec('Каталошки број', product.catalogNumber)}
                        {spec('Единица мера', product.unit)}
                        {spec('Земја на потекло', product.countryOfOrigin)}
                        {spec('Цена без ДДВ', `${formatDen(product.priceExclVat)} ден`)}
                    </dl>

                    <div className="mt-auto">
                        <AddToRequest product={product} />
                        <p className="mt-2 text-xs text-gray-500">
                            Барањето не е нарачка и не се плаќа онлајн. Ве контактираме за потврда, а
                            плаќањето и преземањето се во продавница.
                        </p>
                    </div>
                </div>
            </div>

            {related.length > 0 && (
                <section className="mt-10">
                    <h2 className="mb-4 text-lg font-semibold">Слични производи</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {related.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </>
    )
}
