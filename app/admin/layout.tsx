import Link from 'next/link';
import { getAdminUser } from '@/lib/session';

const TABS = [
  { href: '/admin', label: 'Категории' },
  { href: '/admin/baranja', label: 'Барања' },
  { href: '/admin/korisnici', label: 'Корисници' }
];

// The proxy already guarantees an admin here; this is the panel's own navigation. Signing out
// lives in the site header, so there is no second button for it.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminUser();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-sm">
        <nav className="flex flex-wrap gap-1">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <span className="text-sm font-medium text-gray-900">{admin?.email}</span>
      </div>
      {children}
    </>
  );
}
