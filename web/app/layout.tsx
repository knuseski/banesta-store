import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'
import { CartBadge } from '@/components/CartBadge'

export const metadata: Metadata = {
    title: 'Банеста Палапласт — системи за наводнување',
    description:
        'Опрема и системи за наводнување: прскалки, капка по капка, фитинзи, вентили, филтери и контролери.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="mk">
            <body className="min-h-screen">
                <header className="bg-primary-500 text-white">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
                        <Link href="/" className="leading-tight">
                            <span className="block text-2xl font-bold">Banesta Palaplast</span>
                            <span className="block text-sm text-white/70">
                                Системи за наводнување и опрема
                            </span>
                        </Link>
                        <nav className="flex items-center gap-2">
                            <CartBadge />
                            <Link
                                href="/admin"
                                className="rounded-md bg-white/15 px-3 py-2 text-sm font-medium hover:bg-white/25"
                            >
                                Админ
                            </Link>
                        </nav>
                    </div>
                </header>
                <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
                <footer className="mx-auto max-w-7xl px-4 py-10 text-sm text-gray-500">
                    Нарачките се преземаат и плаќаат во продавница. Онлајн не се врши плаќање.
                </footer>
            </body>
        </html>
    )
}
