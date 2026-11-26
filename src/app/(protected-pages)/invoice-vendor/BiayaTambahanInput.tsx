'use client'
import { Button, Input } from '@/components/ui'
import { HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi'
import { formatNum, formatRupiah } from '@/utils/formatNumber'

export type BarisBiaya = { nama: string; nominal: string }

/** Ubah ke payload API: baris tanpa nama/nominal dibuang. */
export const kePayloadBiaya = (baris: BarisBiaya[]) =>
    baris
        .filter(b => b.nama.trim() && Number(b.nominal) > 0)
        .map(b => ({ nama: b.nama.trim(), nominal: Number(b.nominal) }))

export const totalBiaya = (baris: BarisBiaya[]) =>
    baris.reduce((s, b) => s + (b.nama.trim() ? Number(b.nominal) || 0 : 0), 0)

/** Ada baris yang diisi setengah (nama tanpa nominal atau sebaliknya). */
export const biayaBelumLengkap = (baris: BarisBiaya[]) =>
    baris.some(b => (b.nama.trim() !== '') !== (Number(b.nominal) > 0))

type Props = {
    value: BarisBiaya[]
    onChange: (baris: BarisBiaya[]) => void
}

/** Daftar biaya tambahan invoice vendor (nama + nominal bebas). Tidak dikenai PPN/PPh. */
export default function BiayaTambahanInput({ value, onChange }: Props) {
    const ubah = (i: number, ubahan: Partial<BarisBiaya>) =>
        onChange(value.map((b, j) => (j === i ? { ...b, ...ubahan } : b)))

    return (
        <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
                <div>
                    <p className="text-sm font-semibold">Biaya Tambahan</p>
                    <p className="text-xs text-gray-400">mis. tol, parkir, kuli bongkar — ditambahkan ke total, tidak dikenai PPN/PPh</p>
                </div>
                <Button type="button" size="xs" icon={<HiOutlinePlus />}
                    onClick={() => onChange([...value, { nama: '', nominal: '' }])}>
                    Tambah Biaya
                </Button>
            </div>
            {value.length === 0 ? (
                <p className="text-xs text-gray-400 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 px-3 py-3 text-center">
                    Belum ada biaya tambahan
                </p>
            ) : (
                <div className="flex flex-col gap-2">
                    {value.map((b, i) => {
                        const setengah = (b.nama.trim() !== '') !== (Number(b.nominal) > 0)
                        return (
                            <div key={i} className="flex items-center gap-2">
                                <Input className="flex-1" placeholder="Nama biaya" value={b.nama} invalid={setengah && !b.nama.trim()}
                                    onChange={e => ubah(i, { nama: e.target.value })} />
                                <Input className="w-48" prefix="Rp" placeholder="0" invalid={setengah && !(Number(b.nominal) > 0)}
                                    value={b.nominal ? formatNum(Number(b.nominal)) : ''}
                                    onChange={e => ubah(i, { nominal: e.target.value.replace(/\D/g, '') })} />
                                <button type="button" title="Hapus biaya"
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/20 shrink-0"
                                    onClick={() => onChange(value.filter((_, j) => j !== i))}>
                                    <HiOutlineTrash className="text-lg" />
                                </button>
                            </div>
                        )
                    })}
                    <div className="flex justify-end text-sm text-gray-500 dark:text-gray-400 pr-11">
                        Subtotal biaya tambahan: <span className="font-semibold tabular-nums ml-1">{formatRupiah(totalBiaya(value))}</span>
                    </div>
                </div>
            )}
        </div>
    )
}
