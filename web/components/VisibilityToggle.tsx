'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

export function VisibilityToggle({ categoryId, visible }: { categoryId: number; visible: boolean }) {
    const router = useRouter()
    const [optimistic, setOptimistic] = useState(visible)
    const [pending, startTransition] = useTransition()
    const [failed, setFailed] = useState(false)

    async function toggle() {
        const next = !optimistic
        setOptimistic(next)
        setFailed(false)
        try {
            const res = await fetch(`/api/admin/categories/${categoryId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ visible: next }),
            })
            if (!res.ok) throw new Error()
            startTransition(() => router.refresh())
        } catch {
            // Put the switch back rather than leave it showing a state the database does not hold.
            setOptimistic(!next)
            setFailed(true)
        }
    }

    return (
        <button
            type="button"
            onClick={toggle}
            disabled={pending}
            title={failed ? 'Промената не е зачувана' : undefined}
            className={`w-28 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                optimistic
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            } ${failed ? 'ring-2 ring-red-400' : ''}`}
        >
            {optimistic ? 'Прикажано' : 'Скриено'}
        </button>
    )
}
