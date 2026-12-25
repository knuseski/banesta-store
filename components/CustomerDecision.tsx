'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// The customer's only write after submitting: take the reduced order, or walk away from it. The
// route takes an intent rather than a status, so this cannot be talked into any other move.
export function CustomerDecision({ requestId }: { requestId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(action: 'accept' | 'decline') {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/requests/${requestId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action })
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? 'Неуспешно.');
      return;
    }
    router.refresh();
  }

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <h2 className="font-semibold text-amber-900">Потребна е ваша потврда</h2>
      <p className="mt-1 text-sm text-amber-900">
        Продавницата не може да го достави целото барање. Подолу е тоа што може да го добиете и
        новиот износ. Ако ви одговара, потврдете.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => send('accept')}
          className="rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-60"
        >
          Прифаќам
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => send('decline')}
          className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
        >
          Откажи го барањето
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
