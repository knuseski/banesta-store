import { getAdminSession } from '@/lib/session';

// Middleware already guarantees a session here; this only shows who it belongs to and offers the
// way out.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 text-sm shadow-sm">
        <span className="text-gray-500">
          Најавени сте како <span className="font-medium text-gray-900">{session?.email}</span>
        </span>
        <form action="/api/auth/signout" method="post">
          <button
            type="submit"
            className="rounded-md border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
          >
            Одјава
          </button>
        </form>
      </div>
      {children}
    </>
  );
}
