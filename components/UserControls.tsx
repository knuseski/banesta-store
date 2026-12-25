'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Role, UserStatus } from '@/lib/users';

// Role and block for one account. Refusals from the server are shown rather than swallowed: the
// one that matters is "this is the last admin", which the customer of this UI needs to read.
export function UserControls({
  userId,
  role,
  status,
  isSelf
}: {
  userId: number;
  role: Role;
  status: UserStatus;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(change: { role: Role } | { status: UserStatus }) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(change)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Промената не успеа');
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Промената не успеа');
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || pending;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <select
          value={role}
          disabled={disabled}
          onChange={(e) => patch({ role: e.target.value as Role })}
          className="h-8 rounded-md border border-gray-300 px-2 text-xs disabled:opacity-60"
          aria-label="Улога"
        >
          <option value="user">Корисник</option>
          <option value="admin">Администратор</option>
        </select>
        <button
          type="button"
          disabled={disabled}
          onClick={() => patch({ status: status === 'active' ? 'blocked' : 'active' })}
          className={`w-24 rounded-md px-3 py-1.5 text-xs font-medium transition disabled:opacity-60 ${
            status === 'active'
              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              : 'bg-red-100 text-red-800 hover:bg-red-200'
          }`}
        >
          {status === 'active' ? 'Блокирај' : 'Одблокирај'}
        </button>
      </div>
      {isSelf && <span className="text-xs text-gray-400">ова сте вие</span>}
      {error && <span className="max-w-xs text-right text-xs text-red-600">{error}</span>}
    </div>
  );
}
