'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { statusLabel } from '@/lib/format';
import { allowedTransitions, type RequestStatus } from '@/lib/workflow';

// Everything the shop can do to a request that is not a line-by-line review: move it on, park it
// until a delivery arrives, or just say something. The buttons are generated from the same
// transition table the server enforces, so a button that appears is a button that works.
export function RequestStatusControls({
  requestId,
  status
}: {
  requestId: number;
  status: RequestStatus;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState(false);
  const [expectedAt, setExpectedAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const moves = allowedTransitions(status, 'shop');

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/requests/${requestId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    setBusy(false);
    if (!res.ok) {
      const parsed = await res.json().catch(() => ({}));
      setError(parsed.error ?? 'Неуспешно.');
      return;
    }
    setNote('');
    setExpectedAt('');
    router.refresh();
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-semibold">Дејства</h2>

      <label className="block text-sm">
        <span className="mb-1 block text-xs uppercase tracking-wide text-gray-500">Коментар</span>
        <textarea
          value={note}
          rows={2}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
          placeholder="На пр. стоката пристигнува во четврток."
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>
      <label className="mt-2 flex items-center gap-2 text-sm text-gray-600">
        <input
          type="checkbox"
          checked={internal}
          disabled={busy}
          onChange={(e) => setInternal(e.target.checked)}
        />
        {/* Without this every note written for the shop would land on the customer's page. */}
        Интерно (купувачот не го гледа)
      </label>

      {moves.includes('awaiting_stock') && (
        <label className="mt-3 block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-gray-500">
            Се очекува на (за „Се очекува“)
          </span>
          <input
            type="date"
            value={expectedAt}
            disabled={busy}
            onChange={(e) => setExpectedAt(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !note.trim()}
          onClick={() => send({ note, internal })}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          Само коментар
        </button>
        {moves.map((to) => (
          <button
            key={to}
            type="button"
            disabled={busy}
            onClick={() =>
              send({
                status: to,
                note: note || undefined,
                expectedAt: to === 'awaiting_stock' && expectedAt ? expectedAt : undefined
              })
            }
            className={
              to === 'cancelled'
                ? 'rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50'
                : 'rounded-md bg-primary-500 px-3 py-2 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-50'
            }
          >
            {statusLabel(to)}
          </button>
        ))}
        {moves.length === 0 && (
          <p className="text-sm text-gray-500">Барањето е завршено и не може да се менува.</p>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
