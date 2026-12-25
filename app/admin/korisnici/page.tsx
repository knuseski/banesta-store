import { UserControls } from '@/components/UserControls';
import { getAdminUser } from '@/lib/session';
import { listUsers } from '@/lib/users';

export const dynamic = 'force-dynamic';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('mk-MK', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default async function AdminUsersPage() {
  const [users, me] = await Promise.all([listUsers(), getAdminUser()]);
  const admins = users.filter((u) => u.role === 'admin').length;
  const blocked = users.filter((u) => u.status === 'blocked').length;

  return (
    <>
      <div className="mb-4">
        <h1 className="text-xl font-bold">Корисници</h1>
        <p className="text-sm text-gray-500">
          {users.length} сметки · {admins} администратори · {blocked} блокирани. Сметките се
          создаваат при најава со Google. Податоците се само за читање; се менуваат улогата и
          блокирањето.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 text-left text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Сметка</th>
              <th className="px-4 py-3 text-right font-medium">Барања</th>
              <th className="px-4 py-3 font-medium">Регистриран</th>
              <th className="px-4 py-3 font-medium">Последна најава</th>
              <th className="px-4 py-3 text-right font-medium">Улога и статус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user) => (
              <tr key={user.id} className={user.status === 'active' ? '' : 'bg-red-50/40'}>
                <td className="px-4 py-3">
                  <div className="font-medium">{user.name ?? '—'}</div>
                  <div className="text-xs text-gray-500">{user.email}</div>
                </td>
                <td className="px-4 py-3 text-right">{user.requestCount}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(user.createdAt)}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(user.lastLoginAt)}</td>
                <td className="px-4 py-3">
                  <UserControls
                    userId={user.id}
                    role={user.role}
                    status={user.status}
                    isSelf={user.id === me?.id}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
