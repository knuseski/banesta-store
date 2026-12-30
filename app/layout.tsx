import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { CartBadge } from '@/components/CartBadge';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Банеста Палапласт — системи за наводнување',
  description:
    'Опрема и системи за наводнување: прскалки, капка по капка, фитинзи, вентили, филтери и контролери.'
};

const NAV_LINK = 'rounded-md bg-white/15 px-3 py-2 text-sm font-medium hover:bg-white/25';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the session here is what makes the whole app render per request. Everything but the
  // not-found page was already dynamic, so this costs one small query and no caching.
  const user = await getCurrentUser();

  return (
    <html lang="mk">
      <body className="min-h-screen">
        <header className="bg-primary-500 text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="leading-tight">
              <span className="block text-2xl font-bold">Banesta Palaplast</span>
              <span className="block text-sm text-white/70">Системи за наводнување и опрема</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-2">
              {/* An admin does not shop: no basket, and the requests they care about are every
                  customer's rather than their own. The proxy is what enforces the difference;
                  the nav only stops offering what the role cannot use. */}
              {user?.role === 'admin' ? (
                <>
                  <Link href="/admin/baranja" className={NAV_LINK}>
                    Барања
                  </Link>
                  <Link href="/admin" className={NAV_LINK}>
                    Админ
                  </Link>
                </>
              ) : (
                <CartBadge signedIn={!!user} />
              )}
              {user ? (
                <>
                  {user.role !== 'admin' && (
                    <Link href="/moi-baranja" className={NAV_LINK}>
                      Мои барања
                    </Link>
                  )}
                  <form action="/api/auth/signout" method="post">
                    <button type="submit" className={NAV_LINK} title={user.email}>
                      Одјава
                    </button>
                  </form>
                </>
              ) : (
                <Link href="/najava" className={NAV_LINK}>
                  Најава
                </Link>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 py-10 text-sm text-gray-500">
          Нарачките се преземаат и плаќаат во продавница. Онлајн не се врши плаќање.
        </footer>
      </body>
    </html>
  );
}
