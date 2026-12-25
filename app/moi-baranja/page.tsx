import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { getRequestsForUser } from '@/lib/requests';
import { formatDen, customerStatusLabel, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function MyRequestsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/najava?next=%2Fmoi-baranja');

  const requests = await getRequestsForUser(user.id);

  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Мои барања</h1>
      <p className="mb-4 text-sm text-gray-500">
        Статусот го менува продавницата. Плаќањето и преземањето се вршат на лице место.
      </p>

      {requests.length === 0 ? (
        <div className="rounded-lg bg-white p-10 text-center text-gray-500 shadow-sm">
          <p>Сè уште немате испратено барање.</p>
          <Link href="/" className="mt-4 inline-block font-medium text-primary-600 hover:underline">
            Разгледајте ги производите
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => (
            <li key={request.id} className="rounded-lg bg-white shadow-sm">
              <Link href={`/moi-baranja/${request.id}`} className="block p-4 hover:bg-gray-50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-primary-700">{request.reference}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone(request.status)}`}
                  >
                    {customerStatusLabel(request.status)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-gray-600">{request.items}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
                  <span>
                    {request.createdAt} · {request.itemCount} ставки
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatDen(request.agreedTotal ?? request.total)} ден
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
