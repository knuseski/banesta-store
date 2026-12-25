import { statusLabel } from '@/lib/format';
import type { RequestEvent } from '@/lib/request-workflow';

// Status changes and comments in one list, which is the only honest way to read them: a comment
// usually explains the change that came with it.
export function RequestTimeline({ events }: { events: RequestEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-gray-500">Сè уште нема настани.</p>;
  }
  return (
    <ol className="space-y-3 text-sm">
      {events.map((event) => (
        <li key={event.id} className="border-l-2 border-gray-200 pl-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span>{event.createdAt}</span>
            {event.actorName || event.actorEmail ? (
              <span>· {event.actorName ?? event.actorEmail}</span>
            ) : null}
            {event.internal && (
              <span className="rounded bg-gray-200 px-1.5 py-0.5 font-medium text-gray-700">
                интерно
              </span>
            )}
          </div>
          {event.toStatus && (
            <div className="mt-0.5">
              {event.fromStatus ? `${statusLabel(event.fromStatus)} → ` : ''}
              <span className="font-medium">{statusLabel(event.toStatus)}</span>
            </div>
          )}
          {event.note && <p className="mt-0.5 whitespace-pre-wrap">{event.note}</p>}
        </li>
      ))}
    </ol>
  );
}
