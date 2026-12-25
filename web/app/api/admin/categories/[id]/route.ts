import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { setCategoryVisibility } from '@/lib/admin'

// No authentication yet: anyone who can reach this URL can hide a category. That is fine for a
// local demo and must not go to a public deployment as it stands.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const categoryId = Number(id)
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return NextResponse.json({ error: 'invalid category id' }, { status: 400 })
    }

    let body: { visible?: unknown }
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'invalid body' }, { status: 400 })
    }
    if (typeof body.visible !== 'boolean') {
        return NextResponse.json({ error: 'visible must be a boolean' }, { status: 400 })
    }

    await setCategoryVisibility(categoryId, body.visible)
    revalidatePath('/')
    revalidatePath('/admin')
    return NextResponse.json({ id: categoryId, visible: body.visible })
}
