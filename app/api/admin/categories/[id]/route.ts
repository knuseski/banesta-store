import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { setCategoryVisibility } from '@/lib/admin';
import { getAdminSession } from '@/lib/session';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Middleware already blocks this path, so reaching here unauthenticated should be impossible.
  // Checking again anyway keeps the route safe on its own, should the matcher ever be narrowed.
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const categoryId = Number(id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return NextResponse.json({ error: 'invalid category id' }, { status: 400 });
  }

  let body: { visible?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 });
  }
  if (typeof body.visible !== 'boolean') {
    return NextResponse.json({ error: 'visible must be a boolean' }, { status: 400 });
  }

  await setCategoryVisibility(categoryId, body.visible);
  revalidatePath('/');
  revalidatePath('/admin');
  return NextResponse.json({ id: categoryId, visible: body.visible });
}
