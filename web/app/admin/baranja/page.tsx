import Link from 'next/link'
import { getRequests } from '@/lib/admin'
import { formatDen } from '@/lib/format'

const STATUS_LABELS: Record<string, string> = {
    new: 'Ново',
    confirmed: 'Потврдено',
    ready: 'Подготвено',
    collected: 'Преземено',
    cancelled: 'Откажано',
}

// Requests arrive constantly; a build-time snapshot would show none of them.
export const dynamic = 'force-dynamic'

export default async function AdminRequestsPage() {
    const requests = await getRequests()

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold">Барања</h1>
                    <p className="text-sm text-gray-500">
                        Последни {requests.length}. Не се плаќа онлајн — купувачот презема и плаќа во
                        продавница.
                    </p>
                </div>
                <Link
                    href="/admin"
                    className="rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600"
                >
                    Категории
                </Link>
            </div>

            {requests.length === 0 ? (
                <div className="rounded-lg bg-white p-10 text-center text-gray-500 shadow-sm">
                    Сè уште нема барања.
                </div>
            ) : (
                <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
                    <table className="w-full text-sm">
                        <thead className="border-b border-gray-200 text-left text-gray-500">
                            <tr>
                                <th className="px-4 py-3 font-medium">Број</th>
                                <th className="px-4 py-3 font-medium">Датум</th>
                                <th className="px-4 py-3 font-medium">Купувач</th>
                                <th className="px-4 py-3 font-medium">Телефон</th>
                                <th className="px-4 py-3 text-right font-medium">Ставки</th>
                                <th className="px-4 py-3 text-right font-medium">Вкупно</th>
                                <th className="px-4 py-3 font-medium">Статус</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {requests.map((r) => (
                                <tr key={r.id}>
                                    <td className="px-4 py-2 font-medium">{r.reference}</td>
                                    <td className="px-4 py-2 text-gray-500">{r.createdAt}</td>
                                    <td className="px-4 py-2">{r.customerName}</td>
                                    <td className="px-4 py-2">{r.customerPhone}</td>
                                    <td className="px-4 py-2 text-right">{r.itemCount}</td>
                                    <td className="px-4 py-2 text-right font-semibold">
                                        {formatDen(r.total)} ден
                                    </td>
                                    <td className="px-4 py-2">{STATUS_LABELS[r.status] ?? r.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    )
}
