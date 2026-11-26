'use client'
import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Button, Tag, Tooltip, toast, Notification } from '@/components/ui'
import { HiArrowLeft, HiOutlinePencilAlt } from 'react-icons/hi'
import { parseApiError } from '@/utils/error.util'
import { ROUTES } from '@/constants/route.constant'
import { kategoriPemasukanService, KategoriPemasukanMaster } from '@/services/kategoriPemasukan.service'
import FormKategoriPemasukan, { FormKategori, validasiFormKategori } from '../FormKategoriPemasukan'

const keForm = (d: KategoriPemasukanMaster): FormKategori => ({ nama: d.nama, pos_psak: d.pos_psak, aktif: d.aktif })

export default function KategoriPemasukanDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const router = useRouter()
    const [data, setData]       = useState<KategoriPemasukanMaster | null>(null)
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(false)
    const [form, setForm]       = useState<FormKategori>({ nama: '', pos_psak: 'operasi_lain', aktif: true })
    const [errors, setErrors]   = useState<Partial<Record<keyof FormKategori, string>>>({})
    const [saving, setSaving]   = useState(false)

    useEffect(() => {
        kategoriPemasukanService.get(id)
            .then(d => { setData(d); setForm(keForm(d)) })
            .catch(err => toast.push(<Notification type="danger" title={parseApiError(err)} />))
            .finally(() => setLoading(false))
    }, [id])

    const handleSave = async () => {
        const e = validasiFormKategori(form)
        setErrors(e)
        if (Object.keys(e).length > 0) {
            toast.push(<Notification type="danger" title="Periksa kembali data yang belum lengkap" />)
            return
        }
        setSaving(true)
        try {
            const updated = await kategoriPemasukanService.update(id, { nama: form.nama.trim(), pos_psak: form.pos_psak, aktif: form.aktif })
            setData(updated); setForm(keForm(updated)); setEditing(false); setErrors({})
            toast.push(<Notification type="success" title="Kategori pemasukan berhasil diperbarui" />)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <div className="p-6 text-gray-500">Memuat...</div>
    if (!data) return <div className="p-6 text-red-500">Kategori pemasukan tidak ditemukan.</div>

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <button type="button" onClick={() => router.push(ROUTES.KATEGORI_PEMASUKAN)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
                    <HiArrowLeft className="text-xl" />
                </button>
                <div>
                    <h3 className="font-bold">{data.nama}</h3>
                    <p className="text-gray-500 text-sm mt-0.5">Kode: {data.kode}</p>
                </div>
            </div>
            <Card>
                {!editing ? (
                    <>
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-xl flex-shrink-0 select-none">
                                    {data.nama.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="font-semibold text-base text-gray-800 dark:text-gray-100 leading-tight">{data.nama}</p>
                                    <p className="text-sm text-gray-500 mt-1">Kode: {data.kode}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {data.sistem && (
                                    <Tag className="text-xs font-semibold bg-gray-100 text-gray-500 dark:bg-gray-500/20 dark:text-gray-300">Bawaan</Tag>
                                )}
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${data.aktif ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-500'}`}>
                                    {data.aktif ? 'Aktif' : 'Nonaktif'}
                                </span>
                                <Tooltip title="Edit">
                                    <Button variant="solid" size="sm" icon={<HiOutlinePencilAlt />} onClick={() => setEditing(true)} />
                                </Tooltip>
                            </div>
                        </div>
                        <div className="my-5 border-t border-gray-100 dark:border-gray-700" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                            {[
                                { label: 'Nama Kategori', value: data.nama },
                                { label: 'Kode', value: data.kode },
                                { label: 'Baris Laporan Arus Kas (PSAK)', value: data.label_pos_psak },
                                { label: 'Jenis', value: data.sistem ? 'Bawaan sistem (tidak bisa dihapus)' : 'Dibuat pengguna' },
                            ].map(({ label, value }) => (
                                <div key={label}>
                                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
                                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{value}</p>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="default" icon={<HiArrowLeft />} onClick={() => router.back()}>Kembali</Button>
                        </div>
                    </>
                ) : (
                    <form onSubmit={e => { e.preventDefault(); handleSave() }}>
                        <p className="font-semibold text-base text-gray-800 dark:text-gray-100 mb-1">Edit Kategori Pemasukan</p>
                        <p className="text-sm text-gray-500 mb-5">Perubahan nama langsung berlaku di semua pemasukan yang memakai kategori ini.</p>
                        <FormKategoriPemasukan form={form} errors={errors} kode={data.kode} onChange={ubah => setForm(p => ({ ...p, ...ubah }))} />
                        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="plain" onClick={() => { setEditing(false); setForm(keForm(data)); setErrors({}) }}>Kembali</Button>
                            <Button type="submit" variant="solid" loading={saving}>Simpan</Button>
                        </div>
                    </form>
                )}
            </Card>
        </div>
    )
}
