import { redirect } from 'next/navigation';
import { RequestForm } from '@/components/RequestForm';
import { getCurrentUser } from '@/lib/session';

// The proxy turns anonymous visitors away before this runs; the redirect is for the window between
// a session expiring and the next navigation, and so the page never renders without an account.
export const dynamic = 'force-dynamic';

export default async function RequestPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/najava?next=%2Fbaranje');

  return <RequestForm accountName={user.name ?? ''} accountEmail={user.email} />;
}
