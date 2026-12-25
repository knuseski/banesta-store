import { NextResponse } from 'next/server'
import { createRequest, RequestError } from '@/lib/requests'
import type { RequestInput } from '@/lib/types'

export async function POST(request: Request) {
    let body: RequestInput
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'Неисправно барање.' }, { status: 400 })
    }

    try {
        const created = await createRequest({
            customerName: body.customerName,
            customerPhone: body.customerPhone,
            customerEmail: body.customerEmail,
            note: body.note,
            // Only ids and quantities are taken from the browser. Names and prices are read from
            // the database inside createRequest, so a tampered payload cannot set its own price.
            items: (body.items ?? []).map((i) => ({ productId: Number(i.productId), quantity: Number(i.quantity) })),
        })
        return NextResponse.json(created, { status: 201 })
    } catch (err) {
        if (err instanceof RequestError) {
            return NextResponse.json({ error: err.message }, { status: 400 })
        }
        console.error('failed to create request', err)
        return NextResponse.json({ error: 'Барањето не може да се зачува. Обидете се повторно.' }, { status: 500 })
    }
}
