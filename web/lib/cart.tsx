'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type CartLine = {
    productId: number
    name: string
    unit: string | null
    price: number
    quantity: number
}

type State = { lines: CartLine[]; ready: boolean }

const STORAGE_KEY = 'banesta_request'

// The basket lives in localStorage, which is an external store, so it is read through
// useSyncExternalStore rather than mirrored into component state by an effect. That keeps the
// server render and the first client render identical without a hydration dance, and it means two
// open tabs cannot disagree about what is in the basket.
const SERVER_STATE: State = { lines: [], ready: false }
let state: State = SERVER_STATE
let loaded = false

const listeners = new Set<() => void>()

function emit() {
    for (const listener of listeners) listener()
}

function setLines(lines: CartLine[]) {
    state = { lines, ready: true }
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
        // A full or blocked storage should not stop the basket working for this page view.
    }
    emit()
}

function load() {
    if (loaded) return
    loaded = true
    let lines: CartLine[] = []
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) lines = JSON.parse(raw)
    } catch {
        // A corrupt basket is discarded rather than allowed to break every page.
    }
    state = { lines, ready: true }
}

function subscribe(listener: () => void) {
    load()
    listeners.add(listener)
    // Another tab writing the basket updates this one too.
    const onStorage = (e: StorageEvent) => {
        if (e.key !== STORAGE_KEY) return
        try {
            state = { lines: e.newValue ? JSON.parse(e.newValue) : [], ready: true }
        } catch {
            state = { lines: [], ready: true }
        }
        emit()
    }
    window.addEventListener('storage', onStorage)
    return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', onStorage)
    }
}

const getSnapshot = () => state
const getServerSnapshot = () => SERVER_STATE

export function useCart() {
    const { lines, ready } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

    const add = useCallback((line: Omit<CartLine, 'quantity'>, quantity = 1) => {
        const existing = state.lines.find((l) => l.productId === line.productId)
        setLines(
            existing
                ? state.lines.map((l) =>
                      l.productId === line.productId ? { ...l, quantity: l.quantity + quantity } : l,
                  )
                : [...state.lines, { ...line, quantity }],
        )
    }, [])

    const setQuantity = useCallback((productId: number, quantity: number) => {
        setLines(
            quantity <= 0
                ? state.lines.filter((l) => l.productId !== productId)
                : state.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
        )
    }, [])

    const remove = useCallback((productId: number) => {
        setLines(state.lines.filter((l) => l.productId !== productId))
    }, [])

    const clear = useCallback(() => setLines([]), [])

    return {
        lines,
        ready,
        count: lines.reduce((sum, l) => sum + l.quantity, 0),
        total: lines.reduce((sum, l) => sum + l.quantity * l.price, 0),
        add,
        setQuantity,
        remove,
        clear,
    }
}
