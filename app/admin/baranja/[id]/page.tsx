import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequest } from '@/lib/admin';
import { getEvents } from '@/lib/request-workflow';
import { parseId } from '@/lib/params';
import { formatDen, statusLabel, statusTone } from '@/lib/format';
import { RequestReview } from '@/components/RequestReview';
import { RequestStatusControls } from '@/components/RequestStatusControls';
import { RequestTimeline } from '@/components/RequestTimeline';
import type { RequestStatus } from '@/lib/workflow';

type Params = { id: string };

// A request's status changes while the shop works through it, so a cached page would show whatever
// state it held when the page was built.
export const dynamic = 'force-dynamic';

export default async function AdminRequestPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const requestId = parseId(id);
  if (requestId === null) notFound();
  const request = await getRequest(requestId);
  if (!request) notFound();
  // The admin sees internal notes; the customer's own page asks for the same list without them.
  const events = await getEvents(requestId, true);

  const finished = request.status === 'collected' || request.status === 'cancelled';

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
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold">
            Барање {request.reference}
            <span
              className={`rounded px-2 py-0.5 text-xs font-medium ${statusTone(request.status)}`}
            >
              {statusLabel(request.status)}
            </span>
          </h1>
          <p className="text-sm text-gray-500">
            {request.createdAt}
            {request.expectedAt ? ` · се очекува ${request.expectedAt}` : ''}
          </p>
        </div>
        <Link href="/admin/baranja" className="text-sm text-primary-700 hover:underline">
          ← Сите барања
        </Link>
      </div>

      <div className="mb-4 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Купувач</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {field('Име', request.customerName)}
          {field('Телефон', request.customerPhone)}
          {field('Е-пошта', request.customerEmail)}
          {/* Shown only when it differs from the address on the request, which would mean the
              account changed after it was filed. */}
          {request.accountEmail !== request.customerEmail
            ? field('Сметка', request.accountEmail)
            : null}
          {field('Побарано', `${formatDen(request.total)} ден`)}
          {request.agreedTotal !== null
            ? field('Договорено', `${formatDen(request.agreedTotal)} ден`)
            : null}
          {field('Потврдено', request.confirmedAt)}
          {field('Преземено', request.collectedAt)}
          {field('Откажано', request.cancelledAt)}
        </dl>
        {request.note ? (
          <div className="mt-4 border-t border-gray-100 pt-3 text-sm">
            <dt className="text-xs uppercase tracking-wide text-gray-500">
              Забелешка од купувачот
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap">{request.note}</dd>
          </div>
        ) : null}
      </div>

      <div className="mb-4">
        <RequestReview requestId={request.id} items={request.items} disabled={finished} />
        <p className="mt-2 text-xs text-gray-500">
          Цените се запишани при поднесување и не се менуваат со синхронизацијата. Ако намалите
          количина, барањето оди кај купувачот на потврда.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RequestStatusControls requestId={request.id} status={request.status as RequestStatus} />
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">Историја</h2>
          <RequestTimeline events={events} />
        </div>
      </div>
    </>
  );
}
