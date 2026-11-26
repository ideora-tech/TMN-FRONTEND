'use client'
import { useEffect, useState } from 'react'
import { FormItem, Input } from '@/components/ui'
import Select from '@/components/ui/Select'
import { kategoriPemasukanService, KategoriPemasukanPayload, PosPsak } from '@/services/kategoriPemasukan.service'

const AKTIF_OPTIONS = [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }]

export type FormKategori = KategoriPemasukanPayload & { aktif: boolean }

type Props = {
    form: FormKategori
    errors: Partial<Record<keyof FormKategori, string>>
    onChange: (ubah: Partial<FormKategori>) => void
    kode?: string
}

export function validasiFormKategori(form: FormKategori): Partial<Record<keyof FormKategori, string>> {
    const e: Partial<Record<keyof FormKategori, string>> = {}
    if (!form.nama.trim()) e.nama = 'Nama kategori wajib diisi'
    if (!form.pos_psak) e.pos_psak = 'Pilih baris laporan arus kas'
    return e
}

export default function FormKategoriPemasukan({ form, errors, onChange, kode }: Props) {
    const [opsiPos, setOpsiPos] = useState<{ value: PosPsak; label: string }[]>([])

    useEffect(() => {
        kategoriPemasukanService.opsi().then(o => setOpsiPos(o.pos_psak)).catch(() => setOpsiPos([]))
    }, [])

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
            <FormItem label="Nama Kategori" asterisk invalid={!!errors.nama} errorMessage={errors.nama}>
                <Input placeholder="mis. Hibah Pemerintah" value={form.nama} invalid={!!errors.nama}
                    onChange={e => onChange({ nama: e.target.value })} />
            </FormItem>
            {kode !== undefined && (
                <FormItem label="Kode" extra={<span className="text-xs text-gray-400">dibuat otomatis, tidak bisa diubah</span>}>
                    <Input value={kode} disabled />
                </FormItem>
            )}
            <FormItem label="Baris Laporan Arus Kas (PSAK)" asterisk invalid={!!errors.pos_psak} errorMessage={errors.pos_psak}
                extra={<span className="text-xs text-gray-400">menentukan pemasukan ini dijumlahkan di bagian mana</span>}>
                <Select isSearchable={false} placeholder="Pilih baris laporan..." options={opsiPos}
                    value={opsiPos.find(o => o.value === form.pos_psak) ?? null}
                    onChange={opt => onChange({ pos_psak: (opt as { value: PosPsak } | null)?.value ?? form.pos_psak })} />
            </FormItem>
            <FormItem label="Status" extra={<span className="text-xs text-gray-400">nonaktif = tidak muncul di pilihan form pemasukan</span>}>
                <Select isSearchable={false} options={AKTIF_OPTIONS}
                    value={AKTIF_OPTIONS.find(o => o.value === String(form.aktif)) ?? null}
                    onChange={opt => onChange({ aktif: opt?.value === 'true' })} />
            </FormItem>
        </div>
    )
}
