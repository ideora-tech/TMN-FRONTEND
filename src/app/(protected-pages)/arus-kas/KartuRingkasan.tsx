import type { ReactNode } from 'react'
import { formatRupiah } from '@/utils/formatNumber'

export type WarnaKartu = 'emerald' | 'red' | 'blue' | 'gray' | 'amber'

export type ItemKartu = {
    label: string
    nilai: number
    warna: WarnaKartu
    catatan?: string
    aksi?: ReactNode
    /** Bila diisi, kartu bisa diklik (mis. untuk menyaring tabel). */
    onClick?: () => void
    aktif?: boolean
}

const WARNA: Record<WarnaKartu, { kotak: string; label: string; nilai: string }> = {
    emerald: {
        kotak: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30',
        label: 'text-emerald-500 dark:text-emerald-400',
        nilai: 'text-emerald-600 dark:text-emerald-300',
    },
    red: {
        kotak: 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30',
        label: 'text-red-500 dark:text-red-400',
        nilai: 'text-red-600 dark:text-red-300',
    },
    blue: {
        kotak: 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30',
        label: 'text-blue-500 dark:text-blue-400',
        nilai: 'text-blue-600 dark:text-blue-300',
    },
    amber: {
        kotak: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
        label: 'text-amber-500 dark:text-amber-400',
        nilai: 'text-amber-600 dark:text-amber-300',
    },
    gray: {
        kotak: 'bg-gray-50 dark:bg-gray-500/10 border-gray-200 dark:border-gray-600',
        label: 'text-gray-500 dark:text-gray-400',
        nilai: 'text-gray-700 dark:text-gray-200',
    },
}

/** Deretan kartu total — dipakai tab Pemasukan, Pengeluaran, dan Rekap Kas Bank. */
export default function KartuRingkasan({ items }: { items: ItemKartu[] }) {
    return (
        <div className="flex flex-wrap gap-3 px-4 py-3">
            {items.map(item => {
                const w = WARNA[item.warna]
                const kelas = `rounded-lg p-3 border min-w-[180px] text-left ${w.kotak} ${item.aktif ? 'ring-2 ring-offset-1 ring-current ' + w.nilai : ''}`
                if (item.onClick) {
                    return (
                        <div key={item.label} role="button" tabIndex={0} onClick={item.onClick}
                            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.onClick?.() } }}
                            className={`${kelas} cursor-pointer transition hover:shadow-sm`}>
                            <div className="flex items-center justify-between gap-3">
                                <p className={`text-xs font-medium uppercase tracking-wide ${w.label}`}>{item.label}</p>
                                {item.aksi}
                            </div>
                            <p className={`font-bold text-base mt-1 tabular-nums ${w.nilai}`}>{formatRupiah(item.nilai)}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{item.catatan ?? (item.aktif ? 'Disaring · klik untuk lepas' : 'Klik untuk saring')}</p>
                        </div>
                    )
                }
                return (
                    <div key={item.label} className={`rounded-lg p-3 border min-w-[180px] ${w.kotak}`}>
                        <div className="flex items-center justify-between gap-3">
                            <p className={`text-xs font-medium uppercase tracking-wide ${w.label}`}>{item.label}</p>
                            {item.aksi}
                        </div>
                        <p className={`font-bold text-base mt-1 tabular-nums ${w.nilai}`}>{formatRupiah(item.nilai)}</p>
                        {item.catatan && <p className="text-xs text-gray-400 mt-0.5">{item.catatan}</p>}
                    </div>
                )
            })}
        </div>
    )
}
