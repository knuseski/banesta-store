import Link from 'next/link'
import { getAdminCategories } from '@/lib/admin'
import { VisibilityToggle } from '@/components/VisibilityToggle'

// Without this Next prerenders the page at build time and bakes in whatever the catalogue looked
// like then. It reads live data and must run per request.
export const dynamic = 'force-dynamic'

export default async function AdminCategoriesPage() {
    const categories = await getAdminCategories()
    const hidden = categories.filter((c) => !c.visible).length

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold">Категории</h1>
                    <p className="text-sm text-gray-500">
                        {categories.length} групи од ERP · {hidden} скриени. Групите доаѓаат од десктоп
                        апликацијата и не се менуваат овде — се менува само дали се прикажуваат.
                    </p>
                </div>
                <Link
                    href="/admin/baranja"
                    className="rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600"
                >
                    Барања
                </Link>
            </div>

            <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
                <table className="w-full text-sm">
                    <thead className="border-b border-gray-200 text-left text-gray-500">
                        <tr>
                            <th className="px-4 py-3 font-medium">Категорија</th>
                            <th className="px-4 py-3 text-right font-medium">Производи</th>
                            <th className="px-4 py-3 text-right font-medium">Достапни</th>
                            <th className="px-4 py-3 text-right font-medium">На сајт</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {categories.map((c) => (
                            <tr key={c.id} className={c.visible ? '' : 'bg-gray-50 text-gray-400'}>
                                <td className="px-4 py-2">
                                    {c.displayName ?? c.erpName}
                                    {c.displayName && (
                                        <span className="ml-2 text-xs text-gray-400">(ERP: {c.erpName})</span>
                                    )}
                                </td>
                                <td className="px-4 py-2 text-right">{c.productCount}</td>
                                <td className="px-4 py-2 text-right">{c.inStockCount}</td>
                                <td className="px-4 py-2 text-right">
                                    <VisibilityToggle categoryId={c.id} visible={c.visible} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    )
}
