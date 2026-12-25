import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminUser } from '@/lib/session';
import { setUserRole, setUserStatus, UserError } from '@/lib/users';

// The proxy already requires an admin on this path. Checking again keeps the route safe on its
// own, should the matcher ever be narrowed.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: 'invalid user id' }, { status: 400 });
  }

  let body: { role?: unknown; status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 });
  }

  try {
    let updated;
    if (body.role !== undefined) {
      if (body.role !== 'user' && body.role !== 'admin') {
        return NextResponse.json({ error: 'role must be user or admin' }, { status: 400 });
      }
      updated = await setUserRole(userId, body.role);
    } else if (body.status !== undefined) {
      if (body.status !== 'active' && body.status !== 'blocked') {
        return NextResponse.json({ error: 'status must be active or blocked' }, { status: 400 });
      }
      updated = await setUserStatus(userId, body.status);
    } else {
      return NextResponse.json({ error: 'nothing to change' }, { status: 400 });
    }

    revalidatePath('/admin/korisnici');
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof UserError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error('failed to update the user', err);
    return NextResponse.json({ error: 'could not update the user' }, { status: 500 });
  }
}
