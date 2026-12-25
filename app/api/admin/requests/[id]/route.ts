import { NextResponse } from 'next/server';
import { getAdminUser } from '@/lib/session';
import { parseId } from '@/lib/params';
import { STATUSES, type RequestStatus } from '@/lib/workflow';
import { addComment, changeStatus, reviewLines, WorkflowError } from '@/lib/request-workflow';

// The proxy already turned away anyone without an admin session; this reads the account again
// because the handler needs the id to record who acted.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const requestId = parseId((await params).id);
  if (requestId === null) return NextResponse.json({ error: 'no such request' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'expected JSON' }, { status: 400 });
  }
  const payload = body as {
    status?: string;
    note?: string;
    internal?: boolean;
    expectedAt?: string;
    lines?: Array<{ itemId?: number; confirmedQuantity?: number; note?: string }>;
  };

  try {
    // A review decides the status from the lines, so the two are mutually exclusive: accepting
    // both would mean the caller could claim an outcome the quantities do not support.
    if (payload.lines && payload.status)
      return NextResponse.json({ error: 'send either lines or status, not both' }, { status: 400 });

    if (payload.lines) {
      const lines = payload.lines.map((line) => ({
        itemId: Number(line.itemId),
        confirmedQuantity: Number(line.confirmedQuantity),
        note: line.note ?? null
      }));
      const result = await reviewLines({ requestId, actorId: admin.id, lines, note: payload.note });
      return NextResponse.json(result);
    }

    if (payload.status) {
      if (!STATUSES.includes(payload.status as RequestStatus))
        return NextResponse.json({ error: 'unknown status' }, { status: 400 });
      const status = await changeStatus({
        requestId,
        actorId: admin.id,
        actor: 'shop',
        to: payload.status as RequestStatus,
        note: payload.note,
        expectedAt: payload.expectedAt
      });
      return NextResponse.json({ status });
    }

    if (payload.note) {
      await addComment(requestId, admin.id, payload.note, payload.internal === true);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'nothing to do' }, { status: 400 });
  } catch (error) {
    if (error instanceof WorkflowError)
      return NextResponse.json({ error: error.message }, { status: 409 });
    console.error('admin request update failed', error);
    return NextResponse.json({ error: 'could not update the request' }, { status: 500 });
  }
}
