'use client'
import { FormItem, Input } from '@/components/ui'
import Select from '@/components/ui/Select'
import type { KategoriPengajuanPayload } from '@/services/kategoriPengajuan.service'

const AKTIF_OPTIONS = [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }]

export type FormKategori = KategoriPengajuanPayload & { aktif: boolean }

type Props = {
    form: FormKategori
    errors: Partial<Record<keyof FormKategori, string>>
    onChange: (ubah: Partial<FormKategori>) => void
    kode?: string
}

export function validasiFormKategori(form: FormKategori): Partial<Record<keyof FormKategori, string>> {
    return form.nama.trim() ? {} : { nama: 'Nama kategori wajib diisi' }
}

export default function FormKategoriPengajuan({ form, errors, onChange, kode }: Props) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
            <FormItem label="Nama Kategori" asterisk invalid={!!errors.nama} errorMessage={errors.nama}>
                <Input placeholder="mis. Beban Listrik & Air" value={form.nama} invalid={!!errors.nama}
                    onChange={e => onChange({ nama: e.target.value })} />
            </FormItem>
            {kode !== undefined && (
                <FormItem label="Kode" extra={<span className="text-xs text-gray-400">dibuat otomatis, tidak bisa diubah</span>}>
                    <Input value={kode} disabled />
                </FormItem>
            )}
            <FormItem label="Status" extra={<span className="text-xs text-gray-400">nonaktif = tidak muncul di dropdown Tambah Pengajuan</span>}>
                <Select isSearchable={false} options={AKTIF_OPTIONS}
                    value={AKTIF_OPTIONS.find(o => o.value === String(form.aktif)) ?? null}
                    onChange={opt => onChange({ aktif: opt?.value === 'true' })} />
            </FormItem>
        </div>
    )
}
