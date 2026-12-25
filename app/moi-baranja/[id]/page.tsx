import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { getRequestForUser } from '@/lib/requests';
import { getEvents } from '@/lib/request-workflow';
import { parseId } from '@/lib/params';
import { customerStatusLabel, formatDen, formatQty, statusTone } from '@/lib/format';
import { CustomerDecision } from '@/components/CustomerDecision';
import { RequestTimeline } from '@/components/RequestTimeline';

type Params = { id: string };

export const dynamic = 'force-dynamic';

export default async function MyRequestPage({ params }: { params: Promise<Params> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/najava?next=%2Fmoi-baranja');

  const { id } = await params;
  const requestId = parseId(id);
  if (requestId === null) notFound();
  // Scoped to this account in the query: another customer's request is simply not found.
  const request = await getRequestForUser(requestId, user.id);
  if (!request) notFound();

  // Internal notes stay with the shop.
  const events = await getEvents(requestId, false);
  const payable = request.agreedTotal ?? request.total;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold">
            {request.reference}
            <span
              className={`rounded px-2 py-0.5 text-xs font-medium ${statusTone(request.status)}`}
            >
              {customerStatusLabel(request.status)}
            </span>
          </h1>
          <p className="text-sm text-gray-500">
            {request.createdAt}
            {request.expectedAt ? ` · се очекува ${request.expectedAt}` : ''}
          </p>
        </div>
        <Link href="/moi-baranja" className="text-sm text-primary-700 hover:underline">
          ← Мои барања
        </Link>
      </div>

      {request.status === 'awaiting_customer' && (
        <div className="mb-4">
          <CustomerDecision requestId={request.id} />
        </div>
      )}

      <div className="mb-4 overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 text-left text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Производ</th>
              <th className="px-4 py-3 text-right font-medium">Побарано</th>
              <th className="px-4 py-3 text-right font-medium">Потврдено</th>
              <th className="px-4 py-3 text-right font-medium">Износ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {request.items.map((item) => {
              const confirmed = item.confirmedQuantity;
              const changed = confirmed !== null && confirmed !== item.quantity;
              return (
                <tr key={item.id} className={changed ? 'bg-amber-50' : undefined}>
                  <td className="px-4 py-2">
                    <Link href={`/proizvod/${item.productId}`} className="hover:underline">
                      {item.productName}
                    </Link>
                    {item.quantityNote && (
                      <div className="text-xs text-amber-900">{item.quantityNote}</div>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right text-gray-500">
                    {formatQty(item.quantity, item.unit)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {confirmed === null ? (
                      <span className="text-gray-400">—</span>
                    ) : confirmed === 0 ? (
                      <span className="text-red-700">нема</span>
                    ) : (
                      formatQty(confirmed, item.unit)
                    )}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold">
                    {formatDen((confirmed ?? item.quantity) * item.unitPrice)} ден
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-gray-200">
            <tr>
              <td className="px-4 py-3 font-semibold" colSpan={3}>
                За плаќање
              </td>
              <td className="px-4 py-3 text-right text-lg font-bold text-primary-700">
                {formatDen(payable)} ден
              </td>
            </tr>
            {request.agreedTotal !== null && request.agreedTotal !== request.total && (
              <tr>
                <td className="px-4 pb-3 text-xs text-gray-500" colSpan={3}>
                  Првично побарано
                </td>
                <td className="px-4 pb-3 text-right text-xs text-gray-500">
                  {formatDen(request.total)} ден
                </td>
              </tr>
            )}
          </tfoot>
        </table>
      </div>

      <div className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Што се случуваше</h2>
        <RequestTimeline events={events} />
      </div>
    </>
  );
}
