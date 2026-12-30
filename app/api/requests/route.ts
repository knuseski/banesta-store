import { NextResponse } from 'next/server';
import { createRequest, RequestError } from '@/lib/requests';
import { getCurrentUser } from '@/lib/session';
import { sendNewRequestEmails } from '@/lib/mail';
import type { RequestInput } from '@/lib/types';

export async function POST(request: Request) {
  // A request belongs to an account, so staff can answer it and the customer can follow it. The
  // proxy already turns anonymous callers away; this is what reads who it is.
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Потребна е најава.' }, { status: 401 });
  }

  let body: RequestInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Неисправно барање.' }, { status: 400 });
  }

  try {
    const created = await createRequest({
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      // The address comes from the signed-in account, not the form: it is the one we know is real,
      // and it is where any reply about the request would go.
      customerEmail: user.email,
      note: body.note,
      // Only ids and quantities are taken from the browser. Names and prices are read from
      // the database inside createRequest, so a tampered payload cannot set its own price.
      items: (body.items ?? []).map((i) => ({
        productId: Number(i.productId),
        quantity: Number(i.quantity)
      })),
      userId: user.id
    });
    // After the transaction, never inside it: a rolled back request that has already told the
    // customer it was received would be a lie nobody can retract. Awaited rather than left running,
    // because a serverless function is free to stop the moment it has answered, and sendNewRequestEmails
    // swallows its own failures so a refused address cannot turn a saved request into an error.
    await sendNewRequestEmails(created.id);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof RequestError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('failed to create request', err);
    return NextResponse.json(
      { error: 'Барањето не може да се зачува. Обидете се повторно.' },
      { status: 500 }
    );
  }
}
