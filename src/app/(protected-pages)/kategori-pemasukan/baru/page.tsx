'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Button, toast, Notification } from '@/components/ui'
import { HiArrowLeft } from 'react-icons/hi'
import { parseApiError } from '@/utils/error.util'
import { ROUTES } from '@/constants/route.constant'
import { kategoriPemasukanService } from '@/services/kategoriPemasukan.service'
import FormKategoriPemasukan, { FormKategori, validasiFormKategori } from '../FormKategoriPemasukan'

export default function KategoriPemasukanBaruPage() {
    const router = useRouter()
    const [form, setForm] = useState<FormKategori>({ nama: '', pos_psak: 'operasi_lain', aktif: true })
    const [errors, setErrors] = useState<Partial<Record<keyof FormKategori, string>>>({})
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        const e = validasiFormKategori(form)
        setErrors(e)
        if (Object.keys(e).length > 0) {
            toast.push(<Notification type="danger" title="Periksa kembali data yang belum lengkap" />)
            return
        }
        setLoading(true)
        try {
            await kategoriPemasukanService.create({ nama: form.nama.trim(), pos_psak: form.pos_psak, aktif: form.aktif })
            toast.push(<Notification type="success" title="Kategori pemasukan berhasil ditambahkan" />)
            router.push(ROUTES.KATEGORI_PEMASUKAN)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <button type="button" onClick={() => router.back()}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
                    <HiArrowLeft className="text-xl" />
                </button>
                <div>
                    <h3 className="font-bold">Tambah Kategori Pemasukan</h3>
                    <p className="text-gray-500 text-sm mt-0.5">Kategori baru langsung bisa dipilih di form pemasukan Kas Bank</p>
                </div>
            </div>
            <Card>
                <form onSubmit={e => { e.preventDefault(); handleSubmit() }}>
                    <FormKategoriPemasukan form={form} errors={errors} onChange={ubah => setForm(p => ({ ...p, ...ubah }))} />
                    <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button type="button" variant="plain" onClick={() => router.back()}>Kembali</Button>
                        <Button type="submit" variant="solid" loading={loading}>Simpan</Button>
                    </div>
                </form>
            </Card>
        </div>
    )
}
