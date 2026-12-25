import Link from 'next/link'

export function Pager({
    page,
    pageCount,
    searchParams,
}: {
    page: number
    pageCount: number
    searchParams: Record<string, string | undefined>
}) {
    if (pageCount <= 1) return null

    function href(target: number) {
        const next = new URLSearchParams()
        for (const [key, value] of Object.entries(searchParams)) {
            if (value && key !== 'page') next.set(key, value)
        }
        if (target > 1) next.set('page', String(target))
        const qs = next.toString()
        return qs ? `/?${qs}` : '/'
    }

    // A window around the current page: 144 page links would be unusable.
    const from = Math.max(1, Math.min(page - 2, pageCount - 4))
    const to = Math.min(pageCount, from + 4)
    const pages = []
    for (let i = from; i <= to; i++) pages.push(i)

    const base = 'rounded-md border px-3 py-2 text-sm'

    return (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {page > 1 && (
                <Link href={href(page - 1)} className={`${base} border-gray-300 bg-white hover:bg-gray-50`}>
                    Претходна
                </Link>
            )}
            {from > 1 && <span className="px-1 text-gray-400">…</span>}
            {pages.map((p) => (
                <Link
                    key={p}
                    href={href(p)}
                    className={
                        p === page
                            ? `${base} border-primary-500 bg-primary-500 font-semibold text-white`
                            : `${base} border-gray-300 bg-white hover:bg-gray-50`
                    }
                >
                    {p}
                </Link>
            ))}
            {to < pageCount && <span className="px-1 text-gray-400">…</span>}
            {page < pageCount && (
                <Link href={href(page + 1)} className={`${base} border-gray-300 bg-white hover:bg-gray-50`}>
                    Следна
                </Link>
            )}
        </nav>
    )
}
