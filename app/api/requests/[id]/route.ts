import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { parseId } from '@/lib/params';
import { changeStatus, WorkflowError } from '@/lib/request-workflow';

// The customer's half of the negotiation: accept the reduced order, or walk away. Nothing else is
// theirs to do, so the handler takes an intent rather than a status and maps it itself — a client
// cannot name 'ready' here however it phrases the request.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });

  const requestId = parseId((await params).id);
  if (requestId === null) return NextResponse.json({ error: 'no such request' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'expected JSON' }, { status: 400 });
  }
  const { action } = body as { action?: string };
  if (action !== 'accept' && action !== 'decline')
    return NextResponse.json({ error: 'action must be accept or decline' }, { status: 400 });

  try {
    const status = await changeStatus({
      requestId,
      actorId: user.id,
      actor: 'customer',
      to: action === 'accept' ? 'confirmed' : 'cancelled'
    });
    return NextResponse.json({ status });
  } catch (error) {
    if (error instanceof WorkflowError)
      return NextResponse.json({ error: error.message }, { status: 409 });
    console.error('customer request update failed', error);
    return NextResponse.json({ error: 'could not update the request' }, { status: 500 });
  }
}
