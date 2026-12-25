import { redirect } from 'next/navigation';
import { RequestForm } from '@/components/RequestForm';
import { getCurrentUser } from '@/lib/session';

// The proxy turns anonymous visitors away before this runs; the redirect is for the window between
// a session expiring and the next navigation, and so the page never renders without an account.
export const dynamic = 'force-dynamic';

export default async function RequestPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/najava?next=%2Fbaranje');

  // The basket is gone from an admin's nav, but the URL still exists and a bookmark or an old tab
  // will reach it. For them the interesting list is every customer's requests, not an empty cart.
  if (user.role === 'admin') redirect('/admin/baranja');

  return <RequestForm accountName={user.name ?? ''} accountEmail={user.email} />;
}
