'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { formatDen } from '@/lib/format'

export default function RequestPage() {
    const { lines, total, count, ready, setQuantity, remove, clear } = useCart()
    const [form, setForm] = useState({ customerName: '', customerPhone: '', customerEmail: '', note: '' })
    const [sending, setSending] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [done, setDone] = useState<{ reference: string; total: number } | null>(null)

    async function submit(e: React.FormEvent) {
        e.preventDefault()
        setSending(true)
        setError(null)
        try {
            const res = await fetch('/api/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...form,
                    items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
                }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error ?? 'Непозната грешка')
            setDone({ reference: data.reference, total: data.total })
            clear()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Непозната грешка')
        } finally {
            setSending(false)
        }
    }

    if (done) {
        return (
            <div className="mx-auto max-w-xl rounded-lg bg-white p-8 text-center shadow-sm">
                <h1 className="text-xl font-bold">Барањето е испратено</h1>
                <p className="mt-4 text-gray-600">Вашиот број на барање е</p>
                <p className="my-2 text-2xl font-bold text-primary-700">{done.reference}</p>
                <p className="text-gray-600">
                    Вкупно {formatDen(done.total)} ден. Ве контактираме за потврда на достапноста. Плаќањето и
                    преземањето се во продавница.
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-block rounded-md bg-primary-500 px-5 py-2 text-sm font-medium text-white hover:bg-primary-600"
                >
                    Назад кон производите
                </Link>
            </div>
        )
    }

    // Until the basket has been read out of localStorage the server HTML and the first client
    // render must agree, so show nothing conclusive yet.
    if (!ready) return <div className="h-40 rounded-lg bg-white shadow-sm" />

    if (count === 0) {
        return (
            <div className="mx-auto max-w-xl rounded-lg bg-white p-10 text-center text-gray-500 shadow-sm">
                <p>Вашето барање е празно.</p>
                <Link href="/" className="mt-4 inline-block font-medium text-primary-600 hover:underline">
                    Разгледајте ги производите
                </Link>
            </div>
        )
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <section className="rounded-lg bg-white p-6 shadow-sm">
                <h1 className="mb-4 text-xl font-bold">Вашето барање</h1>
                <ul className="divide-y divide-gray-100">
                    {lines.map((line) => (
                        <li key={line.productId} className="flex items-center gap-3 py-3">
                            <div className="flex-1">
                                <Link
                                    href={`/proizvod/${line.productId}`}
                                    className="font-medium hover:underline"
                                >
                                    {line.name}
                                </Link>
                                <p className="text-sm text-gray-500">
                                    {formatDen(line.price)} ден {line.unit ? `/ ${line.unit}` : ''}
                                </p>
                            </div>
                            <input
                                type="number"
                                min={1}
                                value={line.quantity}
                                onChange={(e) => setQuantity(line.productId, Number(e.target.value))}
                                className="h-10 w-20 rounded-md border border-gray-300 px-2 text-sm"
                            />
                            <span className="w-28 text-right font-semibold">
                                {formatDen(line.price * line.quantity)} ден
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(line.productId)}
                                className="rounded px-2 py-1 text-sm text-red-600 hover:bg-red-50"
                                aria-label={`Отстрани ${line.name}`}
                            >
                                ✕
                            </button>
                        </li>
                    ))}
                </ul>
                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4 text-lg font-bold">
                    <span>Вкупно</span>
                    <span className="text-primary-700">{formatDen(total)} ден</span>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                    Износот е информативен и се потврдува при преземање во продавница.
                </p>
            </section>

            <section className="h-fit rounded-lg bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold">Ваши податоци</h2>
                <form onSubmit={submit} className="flex flex-col gap-3">
                    <input
                        required
                        value={form.customerName}
                        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                        placeholder="Име и презиме *"
                        className="h-11 rounded-md border border-gray-300 px-3 text-sm"
                    />
                    <input
                        required
                        value={form.customerPhone}
                        onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                        placeholder="Телефон *"
                        className="h-11 rounded-md border border-gray-300 px-3 text-sm"
                    />
                    <input
                        type="email"
                        value={form.customerEmail}
                        onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                        placeholder="Е-пошта"
                        className="h-11 rounded-md border border-gray-300 px-3 text-sm"
                    />
                    <textarea
                        value={form.note}
                        onChange={(e) => setForm({ ...form, note: e.target.value })}
                        placeholder="Забелешка"
                        rows={3}
                        className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />

                    {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

                    <button
                        type="submit"
                        disabled={sending}
                        className="h-11 rounded-md bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-60"
                    >
                        {sending ? 'Се испраќа…' : 'Испрати барање'}
                    </button>
                    <p className="text-xs text-gray-500">
                        Не се врши онлајн плаќање. Барањето е резервација за преземање во продавница.
                    </p>
                </form>
            </section>
        </div>
    )
}
