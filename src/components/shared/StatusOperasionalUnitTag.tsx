import { Tag } from '@/components/ui'
import type { StatusOperasionalUnit } from '@/services/armadaVendor.service'

const GAYA: Record<StatusOperasionalUnit, { label: string; kelas: string }> = {
    digunakan:         { label: 'Sedang Digunakan',  kelas: 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300' },
    terjadwal:         { label: 'Terjadwal',         kelas: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300' },
    selesai_digunakan: { label: 'Selesai Digunakan', kelas: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300' },
    belum_digunakan:   { label: 'Belum Digunakan',   kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
}

/** Status pemakaian unit vendor, diturunkan backend dari penugasan operasional. */
export default function StatusOperasionalUnitTag({ status }: { status?: StatusOperasionalUnit | null }) {
    if (!status) return <span className="text-gray-400">-</span>
    const gaya = GAYA[status]
    return <Tag className={`text-xs font-semibold whitespace-nowrap ${gaya.kelas}`}>{gaya.label}</Tag>
}
