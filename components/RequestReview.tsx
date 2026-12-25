'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatDen } from '@/lib/format';
import type { AdminRequestItem } from '@/lib/admin';

type Draft = { confirmedQuantity: string; note: string };

// The shop's answer to each line. The quantity is the whole mechanism: leave it as asked and the
// line is accepted, lower it and the customer has to agree, set it to zero and the shop cannot
// supply it at all. The status that follows is decided by the server from these numbers.
export function RequestReview({
  requestId,
  items,
  disabled
}: {
  requestId: number;
  items: AdminRequestItem[];
  disabled: boolean;
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<number, Draft>>(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        {
          confirmedQuantity: String(item.confirmedQuantity ?? item.quantity),
          note: item.quantityNote ?? ''
        }
      ])
    )
  );
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (id: number, patch: Partial<Draft>) =>
    setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

  const total = items.reduce((sum, item) => {
    const qty = Number(drafts[item.id]?.confirmedQuantity);
    return sum + (Number.isFinite(qty) ? qty : 0) * item.unitPrice;
  }, 0);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/requests/${requestId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        note: note || undefined,
        lines: items.map((item) => ({
          itemId: item.id,
          confirmedQuantity: Number(drafts[item.id]?.confirmedQuantity),
          note: drafts[item.id]?.note || null
        }))
      })
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? 'Неуспешно зачувување.');
      return;
    }
    setNote('');
    router.refresh();
  }

  return (
    <div className="overflow-hidden rounded-lg bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-200 text-left text-gray-500">
          <tr>
            <th className="px-4 py-3 font-medium">Производ</th>
            <th className="px-4 py-3 text-right font-medium">Побарано</th>
            <th className="px-4 py-3 text-right font-medium">Ќе дадеме</th>
            <th className="px-4 py-3 font-medium">Забелешка за ставката</th>
            <th className="px-4 py-3 text-right font-medium">Износ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {items.map((item) => {
            const draft = drafts[item.id];
            const qty = Number(draft?.confirmedQuantity);
            const changed = Number.isFinite(qty) && qty !== item.quantity;
            return (
              <tr key={item.id} className={changed ? 'bg-amber-50' : undefined}>
                <td className="px-4 py-2">
                  <div>{item.productName}</div>
                  <div className="text-xs text-gray-500">
                    {formatDen(item.unitPrice)} ден / {item.unit ?? 'ком'}
                  </div>
                </td>
                <td className="px-4 py-2 text-right text-gray-500">
                  {item.quantity} {item.unit}
                </td>
                <td className="px-4 py-2 text-right">
                  <input
                    type="number"
                    min={0}
                    max={item.quantity}
                    step="0.01"
                    value={draft?.confirmedQuantity ?? ''}
                    disabled={disabled || busy}
                    onChange={(e) => set(item.id, { confirmedQuantity: e.target.value })}
                    className="w-24 rounded-md border border-gray-300 px-2 py-1 text-right disabled:bg-gray-50"
                    aria-label={`Потврдена количина за ${item.productName}`}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="text"
                    value={draft?.note ?? ''}
                    disabled={disabled || busy}
                    placeholder={changed ? 'зошто е променето?' : ''}
                    onChange={(e) => set(item.id, { note: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-2 py-1 disabled:bg-gray-50"
                    aria-label={`Забелешка за ${item.productName}`}
                  />
                </td>
                <td className="px-4 py-2 text-right font-semibold">
                  {formatDen((Number.isFinite(qty) ? qty : 0) * item.unitPrice)} ден
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {!disabled && (
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-gray-200 p-4">
          <label className="flex-1 text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-gray-500">
              Порака до купувачот (не е задолжителна)
            </span>
            <input
              type="text"
              value={note}
              disabled={busy}
              onChange={(e) => setNote(e.target.value)}
              placeholder="На пр. имаме само 2 парчиња, останатото во четврток."
              className="w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </label>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-gray-500">Нов износ</div>
            <div className="text-lg font-bold text-primary-700">{formatDen(total)} ден</div>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-60"
          >
            {busy ? 'Се зачувува…' : 'Зачувај преглед'}
          </button>
        </div>
      )}
      {error && <p className="border-t border-gray-200 px-4 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
