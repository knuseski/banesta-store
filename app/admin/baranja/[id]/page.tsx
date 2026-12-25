import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequest } from '@/lib/admin';
import { parseId } from '@/lib/params';
import { formatDen, formatQty, statusLabel } from '@/lib/format';

type Params = { id: string };

// The list it is opened from is force-dynamic for the same reason: a request's status changes while
// the shop works through it, and a cached page would show the state it had at build time.
export const dynamic = 'force-dynamic';

export default async function AdminRequestPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const requestId = parseId(id);
  if (requestId === null) notFound();
  const request = await getRequest(requestId);
  if (!request) notFound();

  const field = (label: string, value: string | null) =>
    value ? (
      <div>
        <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
        <dd className="mt-0.5">{value}</dd>
      </div>
    ) : null;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Барање {request.reference}</h1>
          <p className="text-sm text-gray-500">
            {request.createdAt} · {statusLabel(request.status)}
          </p>
        </div>
        <Link href="/admin/baranja" className="text-sm text-primary-700 hover:underline">
          ← Сите барања
        </Link>
      </div>

      <div className="mb-4 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Купувач</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {field('Име', request.customerName)}
          {field('Телефон', request.customerPhone)}
          {field('Е-пошта', request.customerEmail)}
          {/* The address the request was filed with and the account behind it are the same by
              construction — the route overrides whatever the browser sent — so this is only shown
              when it is not, which would mean the account was changed afterwards. */}
          {request.accountEmail !== request.customerEmail
            ? field('Сметка', request.accountEmail)
            : null}
          {field('Потврдено', request.confirmedAt)}
          {field('Преземено', request.collectedAt)}
          {field('Откажано', request.cancelledAt)}
        </dl>
        {request.note ? (
          <div className="mt-4 border-t border-gray-100 pt-3 text-sm">
            <dt className="text-xs uppercase tracking-wide text-gray-500">Забелешка</dt>
            <dd className="mt-0.5 whitespace-pre-wrap">{request.note}</dd>
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 text-left text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Производ</th>
              <th className="px-4 py-3 font-medium">Шифра</th>
              <th className="px-4 py-3 text-right font-medium">Количина</th>
              <th className="px-4 py-3 text-right font-medium">Цена</th>
              <th className="px-4 py-3 text-right font-medium">ДДВ</th>
              <th className="px-4 py-3 text-right font-medium">Износ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {request.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-2">
                  <Link href={`/proizvod/${item.productId}`} className="hover:underline">
                    {item.productName}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-500">{item.catalogNumber ?? '—'}</td>
                <td className="px-4 py-2 text-right">{formatQty(item.quantity, item.unit)}</td>
                <td className="px-4 py-2 text-right">{formatDen(item.unitPrice)} ден</td>
                <td className="px-4 py-2 text-right text-gray-500">
                  {item.vatRate === null ? '—' : `${formatDen(item.vatRate)}%`}
                </td>
                <td className="px-4 py-2 text-right font-semibold">
                  {formatDen(item.lineTotal)} ден
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-gray-200">
            <tr>
              <td className="px-4 py-3 font-semibold" colSpan={5}>
                Вкупно
              </td>
              <td className="px-4 py-3 text-right text-lg font-bold text-primary-700">
                {formatDen(request.total)} ден
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Цените се запишани при поднесување на барањето и не се менуваат со синхронизацијата.
      </p>
    </>
  );
}
