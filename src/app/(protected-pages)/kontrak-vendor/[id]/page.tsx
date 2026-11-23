'use client'
import { use, useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Button, Dialog, FormItem, Input, Upload, Progress, Tooltip, toast, Notification } from '@/components/ui'
import Select from '@/components/ui/Select'
import DatePicker from '@/components/ui/DatePicker'
import dayjs from 'dayjs'
import axios from 'axios'
import { HiArrowLeft, HiOutlinePencilAlt, HiOutlineTrash, HiPlusCircle, HiOutlineDownload, HiOutlineUpload, HiOutlineClipboardList, HiOutlinePaperAirplane, HiOutlineCheckCircle, HiOutlineDocumentText } from 'react-icons/hi'
import { PiFilePdfDuotone } from 'react-icons/pi'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import LogApprovalDialog from '@/components/shared/LogApprovalDialog'
import AjukanApprovalDialog from '@/components/shared/AjukanApprovalDialog'
import PanelAlurStatus, { KELAS_IKON_LOG_APPROVAL } from '@/components/shared/PanelAlurStatus'
import { parseApiError } from '@/utils/error.util'
import { formatRupiah, formatNum } from '@/utils/formatNumber'
import PajakKontrakFields, { persenAtauNull, labelPersen } from '../PajakKontrakFields'
import { unduhDariApi } from '@/utils/unduhBerkas'
import { ROUTES } from '@/constants/route.constant'
import { API_ENDPOINTS } from '@/constants/api.constant'
import { kontrakVendorService, KontrakVendor, HasilTimpaPasangan } from '@/services/kontrak-vendor.service'
import { armadaVendorService, ArmadaVendor } from '@/services/armadaVendor.service'
import StatusOperasionalUnitTag from '@/components/shared/StatusOperasionalUnitTag'
import { supirVendorService, SupirVendor } from '@/services/supirVendor.service'
import { jenisKendaraanService, JenisKendaraan } from '@/services/jenis-kendaraan.service'

const MEKANISME_OPTIONS = [
    { value: 'unit_only',   label: 'Unit Only' },
    { value: 'unit_driver', label: 'Unit + Driver' },
    { value: 'full',        label: 'All In' },
]
const MEKANISME_LABEL: Record<string, string> = {
    unit_only: 'Unit Only', unit_driver: 'Unit + Driver', full: 'All In',
}

const SATUAN_OPTIONS = [
    { value: 'per trip',  label: 'Per Trip' },
    { value: 'per ton',   label: 'Per Ton' },
    { value: 'per hari',  label: 'Per Hari' },
    { value: 'per bulan', label: 'Per Bulan' },
    { value: 'lumpsum',   label: 'Lumpsum' },
]

const KONTRAK_STATUS_CLASS: Record<string, string> = {
    draft:             'bg-gray-100 text-gray-600',
    menunggu_approval: 'bg-violet-100 text-violet-600',
    aktif:             'bg-emerald-100 text-emerald-600',
    selesai:           'bg-blue-100 text-blue-600',
    batal:             'bg-red-100 text-red-500',
}

const KONTRAK_STATUS_LABEL: Record<string, string> = {
    draft: 'Draft', menunggu_approval: 'Menunggu Approval', aktif: 'Aktif', selesai: 'Selesai', batal: 'Batal',
}

const TAHAP_KONTRAK = [
    { status: 'draft',             label: 'Draft' },
    { status: 'menunggu_approval', label: 'Approval' },
    { status: 'aktif',             label: 'Aktif' },
    { status: 'selesai',           label: 'Selesai' },
]

const LANGKAH_KONTRAK: Record<string, { judul: string; keterangan: string }> = {
    draft:             { judul: 'Siap diberlakukan?',                          keterangan: 'Kontrak perlu disetujui approver dulu sebelum berstatus aktif.' },
    draft_ditolak:     { judul: 'Perbaiki lalu ajukan ulang',                  keterangan: 'Revisi data kontrak sesuai catatan approver, lalu ajukan approval kembali.' },
    menunggu_approval: { judul: 'Kontrak sedang menunggu keputusan approver',  keterangan: 'Mengubah data akan menarik pengajuan dan mengembalikan kontrak ke Draft — ajukan ulang setelah selesai edit.' },
    aktif:             { judul: 'Kontrak sedang berjalan',                     keterangan: 'Unit dan driver vendor dalam kontrak ini bisa ditugaskan ke proyek.' },
    selesai:           { judul: 'Kontrak selesai',                             keterangan: 'Masa kontrak telah berakhir — tidak ada aksi lanjutan.' },
    batal:             { judul: 'Kontrak dibatalkan',                          keterangan: 'Tidak ada aksi lanjutan untuk kontrak ini.' },
}

type TambahUnitForm = {
    nopol: string; merk: string; jenis: string; id_jenis_kendaraan: string
    tahun: string; kapasitas: string; masa_berlaku_stnk: string; masa_berlaku_kir: string
    harga: string
    id_supir_vendor_default: string
    mode_driver: 'ada' | 'baru'
    driver_nama: string; driver_telepon: string; driver_no_sim: string
}
type TambahSupirForm = { nama: string; telepon: string; no_sim: string }
type ItemGagal = { label: string; alasan: string }

const emptyTambahUnit = (): TambahUnitForm => ({
    nopol: '', merk: '', jenis: '', id_jenis_kendaraan: '',
    tahun: '', kapasitas: '', masa_berlaku_stnk: '', masa_berlaku_kir: '',
    harga: '',
    id_supir_vendor_default: '',
    mode_driver: 'ada',
    driver_nama: '', driver_telepon: '', driver_no_sim: '',
})
const emptyTambahSupir = (): TambahSupirForm => ({ nama: '', telepon: '', no_sim: '' })

export default function KontrakVendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const router = useRouter()
    const [data, setData]     = useState<KontrakVendor | null>(null)
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(false)
    const [form, setForm]       = useState<Partial<KontrakVendor> & { nilai_kontrak_str?: string; rate_str?: string; ppn_str?: string; pph_str?: string; termin_str?: string; jumlah_trip_str?: string; jumlah_hari_str?: string }>({})
    const [saving, setSaving]   = useState(false)
    const [errorRate, setErrorRate] = useState('')
    const [selesaiOpen, setSelesaiOpen] = useState(false)
    const [menyelesaikan, setMenyelesaikan] = useState(false)
    const [unitTerikat, setUnitTerikat]   = useState<ArmadaVendor[]>([])
    const [supirTerikat, setSupirTerikat] = useState<SupirVendor[]>([])
    const [jenisOptions, setJenisOptions] = useState<{ value: string; label: string }[]>([])
    const [dialogTambah, setDialogTambah] = useState<'' | 'unit' | 'supir'>('')
    const [unitForm, setUnitForm]   = useState<TambahUnitForm>(emptyTambahUnit())
    const [supirForm, setSupirForm] = useState<TambahSupirForm>(emptyTambahSupir())
    const [tambahErrors, setTambahErrors] = useState<Record<string, string>>({})
    const [menyimpanTambah, setMenyimpanTambah] = useState(false)
    const [downloadingTemplate, setDownloadingTemplate] = useState<'' | 'unit' | 'supir'>('')
    const [uploading, setUploading] = useState<'' | 'unit' | 'supir'>('')
    const [daftarGagal, setDaftarGagal] = useState<{ judul: string; daftar: ItemGagal[] } | null>(null)
    const [timpaKonfirmasi, setTimpaKonfirmasi] = useState<{ jenis: 'unit' | 'supir'; file: File } | null>(null)
    const [unitEdit, setUnitEdit] = useState<ArmadaVendor | null>(null)
    const [hapusUnit, setHapusUnit] = useState<ArmadaVendor | null>(null)
    const [draftUnits, setDraftUnits] = useState<TambahUnitForm[]>([])
    const [menyimpanDraft, setMenyimpanDraft] = useState<number | null>(null)
    const [draftErrors, setDraftErrors] = useState<Record<number, string>>({})
    const [menghapusUnit, setMenghapusUnit] = useState(false)
    const [logOpen, setLogOpen] = useState(false)
    const [downloadingExport, setDownloadingExport] = useState(false)
    const [prosesPo, setProsesPo] = useState<'' | 'terbit' | 'cetak'>('')
    const [kontrakPayungOptions, setKontrakPayungOptions] = useState<{ value: string; label: string }[]>([])

    const toFormState = (d: KontrakVendor) => ({
        ...d,
        nilai_kontrak_str: d.nilai_kontrak ? String(d.nilai_kontrak) : '',
        rate_str:          d.rate != null ? String(d.rate) : '',
        ppn_str:           d.ppn_persen != null ? String(d.ppn_persen) : '',
        pph_str:           d.pph_persen != null ? String(d.pph_persen) : '',
        termin_str:        d.termin_pembayaran_hari != null ? String(d.termin_pembayaran_hari) : '',
        jumlah_trip_str:   d.jumlah_trip != null ? String(d.jumlah_trip) : '',
        jumlah_hari_str:   d.jumlah_hari != null ? String(d.jumlah_hari) : '',
    })

    useEffect(() => {
        kontrakVendorService.get(id)
            .then(d => {
                setData(d)
                setForm(toFormState(d))
            })
            .catch(err => toast.push(<Notification type="danger" title={parseApiError(err)} />))
            .finally(() => setLoading(false))
    }, [id])

    const muatKontrak = useCallback(() => {
        kontrakVendorService.get(id)
            .then(d => {
                setData(d)
                setForm(toFormState(d))
            })
            .catch(() => {})
    }, [id])

    const muatTerikat = useCallback(() => {
        if (!data?.id_vendor) return
        armadaVendorService.list(1, 500, data.id_vendor)
            .then(res => setUnitTerikat(res.data.filter(u => u.id_kontrak_vendor === id)))
            .catch(() => {})
        supirVendorService.list(1, 500, data.id_vendor)
            .then(res => setSupirTerikat(res.data.filter(s => s.id_kontrak_vendor === id)))
            .catch(() => {})
    }, [data?.id_vendor, id])

    useEffect(() => { muatTerikat() }, [muatTerikat])

    useEffect(() => {
        jenisKendaraanService.list(1, 100)
            .then(res => setJenisOptions(res.data.map((j: JenisKendaraan) => ({ value: j.id_jenis_kendaraan, label: j.nama_jenis }))))
            .catch(() => {})
    }, [])

    const pilihJenis = (idJenis: string) => ({
        id_jenis_kendaraan: idJenis,
        jenis: jenisOptions.find(o => o.value === idJenis)?.label ?? '',
    })

    useEffect(() => {
        if (!data?.id_vendor) { setKontrakPayungOptions([]); return }
        kontrakVendorService.list(1, { id_vendor: data.id_vendor, limit: '200' })
            .then(res => setKontrakPayungOptions(res.data
                .filter(k => !k.id_kontrak_induk && k.id_kontrak_vendor !== id)
                .map(k => ({
                    value: k.id_kontrak_vendor,
                    label: `${k.nomor_kontrak || `Kontrak ${k.id_kontrak_vendor.slice(0, 8)}`} — ${MEKANISME_LABEL[k.mekanisme] ?? k.mekanisme}`,
                }))))
            .catch(() => {})
    }, [data?.id_vendor, id])

    const handleSave = async () => {
        if (form.satuan === 'per trip' && !(Number(form.rate_str) > 0)) {
            setErrorRate('Rate wajib diisi untuk satuan Per Trip')
            return
        }
        if (form.rate_str && form.nilai_kontrak_str && Number(form.rate_str) > Number(form.nilai_kontrak_str)) {
            setErrorRate('Rate tidak boleh lebih besar dari nilai kontrak')
            return
        }
        setErrorRate('')
        setSaving(true)
        try {
            const updated = await kontrakVendorService.update(id, {
                mekanisme:       form.mekanisme,
                nomor_kontrak:   form.nomor_kontrak?.trim() || null,
                jenis_layanan:   form.jenis_layanan?.trim() || null,
                rate:            form.rate_str ? Number(form.rate_str) : null,
                satuan:          form.satuan || null,
                ppn_persen:      persenAtauNull(form.ppn_str),
                pph_persen:      persenAtauNull(form.pph_str),
                termin_pembayaran_hari: form.termin_str ? Number(form.termin_str) : null,
                jumlah_trip:     form.jumlah_trip_str ? Number(form.jumlah_trip_str) : null,
                jumlah_hari:     form.jumlah_hari_str ? Number(form.jumlah_hari_str) : null,
                nilai_kontrak:   Number(form.nilai_kontrak_str || '0'),
                tanggal_mulai:   form.tanggal_mulai ?? null,
                tanggal_selesai: form.tanggal_selesai ?? null,
                id_kontrak_induk: form.id_kontrak_induk ?? null,
            })
            setData(updated)
            setForm(toFormState(updated))
            setEditing(false)
            toast.push(<Notification type="success" title="Kontrak berhasil diperbarui" />)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setSaving(false)
        }
    }

    const [ajukanOpen, setAjukanOpen] = useState(false)

    const handleSelesaikan = async () => {
        setMenyelesaikan(true)
        try {
            const updated = await kontrakVendorService.selesaikan(id)
            setData(updated)
            setForm(toFormState(updated))
            setSelesaiOpen(false)
            toast.push(<Notification type="success" title="Kontrak ditandai selesai" />)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenyelesaikan(false)
        }
    }

    const handleExport = async () => {
        setDownloadingExport(true)
        try {
            const res = await axios.get(API_ENDPOINTS.KONTRAK_VENDOR_EXPORT_PDF(id), { responseType: 'blob' })
            const href = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = href
            link.download = `kontrak-${data?.nomor_kontrak ?? id}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(href)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setDownloadingExport(false)
        }
    }

    const handleTerbitkanPo = async () => {
        setProsesPo('terbit')
        try {
            const updated = await kontrakVendorService.terbitkanPo(id)
            setData(updated)
            setForm(toFormState(updated))
            toast.push(<Notification type="success" title={`PO ${updated.nomor_po ?? ''} berhasil diterbitkan`} />)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setProsesPo('')
        }
    }

    const handleCetakPo = async () => {
        setProsesPo('cetak')
        try {
            await unduhDariApi(API_ENDPOINTS.KONTRAK_VENDOR_PO_PDF(id), {}, `${data?.nomor_po ?? 'purchase-order'}.pdf`)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setProsesPo('')
        }
    }

    const tutupDialogTambah = () => {
        setDialogTambah('')
        setUnitEdit(null)
        setUnitForm(emptyTambahUnit())
        setSupirForm(emptyTambahSupir())
        setTambahErrors({})
    }

    const bukaEditUnit = (u: ArmadaVendor) => {
        setUnitEdit(u)
        setUnitForm({
            nopol: u.nopol ?? '',
            merk: u.merk ?? '',
            jenis: u.jenis ?? '',
            id_jenis_kendaraan: u.id_jenis_kendaraan
                ?? jenisOptions.find(o => o.label.toLowerCase() === (u.jenis ?? '').trim().toLowerCase())?.value
                ?? '',
            tahun: u.tahun != null ? String(u.tahun) : '',
            kapasitas: u.kapasitas ?? '',
            masa_berlaku_stnk: u.masa_berlaku_stnk ?? '',
            masa_berlaku_kir: u.masa_berlaku_kir ?? '',
            harga: u.harga_kontrak != null && u.harga_kontrak > 0 ? String(Math.round(u.harga_kontrak)) : '',
            id_supir_vendor_default: u.id_supir_vendor_default ?? '',
            mode_driver: 'ada',
            driver_nama: driverDariUnit(u)?.nama ?? '',
            driver_telepon: driverDariUnit(u)?.telepon ?? '',
            driver_no_sim: driverDariUnit(u)?.no_sim ?? '',
        })
    }

    const jalankanHapusUnit = async () => {
        if (!hapusUnit) return
        setMenghapusUnit(true)
        try {
            await armadaVendorService.delete(hapusUnit.id_armada_vendor)
            toast.push(<Notification type="success" title="Unit dihapus dari kontrak" />)
            setHapusUnit(null)
            muatTerikat()
            muatKontrak()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
            setHapusUnit(null)
        } finally {
            setMenghapusUnit(false)
        }
    }

    const ubahDraftUnit = (i: number, patch: Partial<TambahUnitForm>) =>
        setDraftUnits(prev => prev.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))

    const hapusDraftUnit = (i: number) => {
        setDraftUnits(prev => prev.filter((_, idx) => idx !== i))
        setDraftErrors(prev => { const e = { ...prev }; delete e[i]; return e })
    }

    const simpanDraftUnit = async (i: number) => {
        if (!data) return
        const row = draftUnits[i]
        if (!row.nopol.trim() || !row.masa_berlaku_stnk || !row.masa_berlaku_kir) {
            setDraftErrors(prev => ({ ...prev, [i]: !row.nopol.trim() ? 'Nopol wajib diisi' : 'Habis masa berlaku STNK & KIR wajib diisi' }))
            return
        }
        if (nilaiDariUnit && !(Number(row.harga) > 0)) {
            setDraftErrors(prev => ({ ...prev, [i]: 'Harga wajib diisi — unit lain di kontrak ini sudah berharga' }))
            return
        }
        setMenyimpanDraft(i)
        try {
            let idDriverDefault: string | null = null
            if (kontrakPaket && row.mode_driver === 'ada' && row.id_supir_vendor_default) {
                idDriverDefault = row.id_supir_vendor_default
            } else if (kontrakPaket && row.mode_driver === 'baru' && row.driver_nama.trim()) {
                const driverBaru = await supirVendorService.create({
                    id_vendor: data.id_vendor,
                    id_kontrak_vendor: id,
                    nama: row.driver_nama.trim(),
                    telepon: row.driver_telepon.trim() || null,
                    no_sim: row.driver_no_sim.trim() || null,
                })
                idDriverDefault = driverBaru.id_supir_vendor
            }
            await armadaVendorService.create({
                id_vendor: data.id_vendor,
                nopol: row.nopol.trim(),
                merk: row.merk.trim() || null,
                jenis: row.jenis.trim() || null,
                id_jenis_kendaraan: row.id_jenis_kendaraan || null,
                tahun: row.tahun ? Number(row.tahun) : null,
                kapasitas: row.kapasitas.trim() || null,
                masa_berlaku_stnk: row.masa_berlaku_stnk || null,
                masa_berlaku_kir: row.masa_berlaku_kir || null,
                harga_kontrak: Number(row.harga) > 0 ? Number(row.harga) : null,
                id_supir_vendor_default: idDriverDefault,
                id_kontrak_vendor: id,
            })
            toast.push(<Notification type="success" title={`Unit ${row.nopol.trim()} ditambahkan ke kontrak`} />)
            hapusDraftUnit(i)
            muatTerikat()
            muatKontrak()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenyimpanDraft(null)
        }
    }

    const simpanTambahUnit = async () => {
        if (!data) return
        const eV: Record<string, string> = {}
        if (!unitForm.nopol.trim()) eV.nopol = 'Nopol wajib diisi'
        if (!unitForm.masa_berlaku_stnk) eV.stnk = 'Habis masa berlaku STNK wajib diisi'
        if (!unitForm.masa_berlaku_kir) eV.kir = 'Habis masa berlaku KIR wajib diisi'
        if (unitEdit && nilaiDariUnit && !(Number(unitForm.harga) > 0)) eV.harga = 'Harga wajib diisi — unit lain di kontrak ini sudah berharga'
        if (Object.keys(eV).length > 0) {
            setTambahErrors(eV)
            return
        }
        setMenyimpanTambah(true)
        try {
            let idDriverDefault: string | null = unitForm.id_supir_vendor_default || null
            if (kontrakPaket) {
                const namaDriver = unitForm.driver_nama.trim()
                if (unitForm.mode_driver === 'baru' && namaDriver) {
                    const driverBaru = await supirVendorService.create({
                        id_vendor: data.id_vendor,
                        id_kontrak_vendor: id,
                        nama: namaDriver,
                        telepon: unitForm.driver_telepon.trim() || null,
                        no_sim: unitForm.driver_no_sim.trim() || null,
                    })
                    idDriverDefault = driverBaru.id_supir_vendor
                } else if (unitForm.mode_driver === 'baru' || !idDriverDefault) {
                    idDriverDefault = null
                }
            }
            const payload = {
                nopol: unitForm.nopol.trim(),
                merk: unitForm.merk.trim() || null,
                jenis: unitForm.jenis.trim() || null,
                id_jenis_kendaraan: unitForm.id_jenis_kendaraan || null,
                tahun: unitForm.tahun ? Number(unitForm.tahun) : null,
                kapasitas: unitForm.kapasitas.trim() || null,
                masa_berlaku_stnk: unitForm.masa_berlaku_stnk || null,
                masa_berlaku_kir: unitForm.masa_berlaku_kir || null,
                harga_kontrak: Number(unitForm.harga) > 0 ? Number(unitForm.harga) : null,
                id_supir_vendor_default: kontrakPaket ? idDriverDefault : null,
            }
            if (unitEdit) {
                await armadaVendorService.update(unitEdit.id_armada_vendor, payload)
            } else {
                await armadaVendorService.create({ ...payload, id_vendor: data.id_vendor, id_kontrak_vendor: id })
            }
            toast.push(<Notification type="success" title={unitEdit ? 'Unit berhasil diperbarui' : 'Unit berhasil ditambahkan ke kontrak'} />)
            tutupDialogTambah()
            muatTerikat()
            muatKontrak()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenyimpanTambah(false)
        }
    }

    const simpanTambahSupir = async () => {
        if (!data) return
        if (!supirForm.nama.trim()) {
            setTambahErrors({ nama: 'Nama wajib diisi' })
            return
        }
        setMenyimpanTambah(true)
        try {
            await supirVendorService.create({
                id_vendor: data.id_vendor,
                nama: supirForm.nama.trim(),
                telepon: supirForm.telepon.trim() || null,
                no_sim: supirForm.no_sim.trim() || null,
                id_kontrak_vendor: id,
            })
            toast.push(<Notification type="success" title="Supir berhasil ditambahkan ke kontrak" />)
            tutupDialogTambah()
            muatTerikat()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenyimpanTambah(false)
        }
    }

    const unduhTemplate = async (jenis: 'unit' | 'supir') => {
        setDownloadingTemplate(jenis)
        try {
            const res = await axios.get(
                jenis === 'unit'
                    ? (data?.mekanisme !== 'unit_only' ? API_ENDPOINTS.KONTRAK_VENDOR_TEMPLATE_PASANGAN : API_ENDPOINTS.KONTRAK_VENDOR_TEMPLATE_UNIT)
                    : API_ENDPOINTS.SUPIR_VENDOR_IMPORT_TEMPLATE,
                { responseType: 'blob' },
            )
            const href = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = href
            link.download = jenis === 'unit'
                ? (data?.mekanisme !== 'unit_only' ? 'template-import-pasangan-unit-driver.xlsx' : 'template-import-unit-kontrak.xlsx')
                : 'template-import-supir-vendor.xlsx'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(href)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setDownloadingTemplate('')
        }
    }

    const pilihFileTimpa = (jenis: 'unit' | 'supir', files: File[]) => {
        const file = files[0]
        if (!file) return
        setTimpaKonfirmasi({ jenis, file })
    }

    const jalankanTimpa = async () => {
        if (!timpaKonfirmasi || !data) return
        const { jenis, file } = timpaKonfirmasi
        setUploading(jenis)
        try {
            const pakaiPasangan = jenis === 'unit' && data.mekanisme !== 'unit_only'
            const hasil = pakaiPasangan
                ? await kontrakVendorService.timpaPasangan(id, file)
                : jenis === 'unit'
                    ? await kontrakVendorService.timpaUnit(id, file)
                    : await kontrakVendorService.timpaSupir(id, file)
            const ringkasDriver = pakaiPasangan
                ? (() => { const h = hasil as HasilTimpaPasangan; return ` · driver: ${h.driver_ditambah} baru, ${h.driver_diperbarui} diperbarui, ${h.driver_dilepas} dilepas` })()
                : ''
            toast.push(
                <Notification type={hasil.gagal.length > 0 ? 'warning' : 'success'}
                    title={`Unit: ${hasil.ditambah} ditambah, ${hasil.diperbarui} diperbarui, ${hasil.dihapus} dihapus${ringkasDriver}${hasil.gagal.length > 0 ? ` · ${hasil.gagal.length} gagal` : ''}`} />,
            )
            if (hasil.gagal.length > 0) {
                setDaftarGagal({ judul: jenis === 'unit' ? 'Unit Disewa' : 'Supir dari Vendor', daftar: hasil.gagal })
            }
            muatTerikat()
            muatKontrak()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setUploading('')
            setTimpaKonfirmasi(null)
        }
    }

    if (loading) return <div className="p-6 text-gray-500">Memuat...</div>
    if (!data) return <div className="p-6 text-red-500">Kontrak tidak ditemukan.</div>

    const vendorName = data.vendor?.nama_vendor ?? 'Kontrak Vendor'
    const kontrakPaket = data.mekanisme !== 'unit_only'
    const unitBerharga = unitTerikat.filter(u => (u.harga_kontrak ?? 0) > 0).length
    const nilaiDariUnit = unitTerikat.length > 0 && unitBerharga === unitTerikat.length
    const totalHargaUnit = unitTerikat.reduce((total, u) => total + (u.harga_kontrak ?? 0), 0)
    const poBisaDicetak = !!data.nomor_po && (data.status === 'aktif' || data.status === 'selesai')
    const driverDariUnit = (u: ArmadaVendor) => supirTerikat.find(s => s.id_supir_vendor === u.id_supir_vendor_default) ?? null
    const idDriverTerpakai = new Set(unitTerikat.map(u => u.id_supir_vendor_default).filter(Boolean))
    const driverCadangan = supirTerikat.filter(s => !idDriverTerpakai.has(s.id_supir_vendor))
    const DRIVER_BARU = '__baru__'
    const labelDriver = (s: SupirVendor) => `${s.nama}${s.telepon ? ` · ${s.telepon}` : ''}${s.no_sim ? ` · SIM ${s.no_sim}` : ''}`
    const opsiDriver = (idSekarang?: string) => [
        ...supirTerikat
            .filter(s => !idDriverTerpakai.has(s.id_supir_vendor) || s.id_supir_vendor === idSekarang)
            .map(s => ({ value: s.id_supir_vendor, label: labelDriver(s) })),
        { value: DRIVER_BARU, label: '+ Driver baru…' },
    ]
    const pilihDriver = (idDriver: string): Partial<TambahUnitForm> => {
        if (idDriver === DRIVER_BARU) {
            return { mode_driver: 'baru', id_supir_vendor_default: '', driver_nama: '', driver_telepon: '', driver_no_sim: '' }
        }
        const s = supirTerikat.find(x => x.id_supir_vendor === idDriver)
        return {
            mode_driver: 'ada',
            id_supir_vendor_default: idDriver,
            driver_nama: s?.nama ?? '',
            driver_telepon: s?.telepon ?? '',
            driver_no_sim: s?.no_sim ?? '',
        }
    }
    const initial = vendorName.charAt(0).toUpperCase()
    const adalahPayung = (data.jumlah_turunan ?? 0) > 0
    const ditolakInternal = data.status === 'draft' && !!data.alasan_ditolak_internal
    const turunanList = data.turunan ?? []
    const totalNilaiTurunan = data.total_nilai_turunan ?? 0
    const nilaiPayung = data.nilai_kontrak ?? 0
    const persenPakaiPlafon = nilaiPayung > 0 ? Math.round((totalNilaiTurunan / nilaiPayung) * 100) : 0
    const melebihiPlafon = nilaiPayung > 0 && totalNilaiTurunan > nilaiPayung
    const estimasiRate = (() => {
        const rate = Number(form.rate_str)
        if (!form.rate_str || !rate) return null
        if (form.satuan === 'per trip' && form.jumlah_trip_str) return `Estimasi: rate × ${form.jumlah_trip_str} trip = Rp ${formatNum(rate * Number(form.jumlah_trip_str))}`
        if (form.satuan === 'per hari' && form.jumlah_hari_str) return `Estimasi: rate × ${form.jumlah_hari_str} hari = Rp ${formatNum(rate * Number(form.jumlah_hari_str))}`
        return null
    })()

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <button type="button" onClick={() => router.push(ROUTES.KONTRAK_VENDOR)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
                    <HiArrowLeft className="text-xl" />
                </button>
                <div>
                    <h3 className="font-bold">{vendorName}</h3>
                    <p className="text-gray-500 text-sm mt-0.5">{MEKANISME_LABEL[data.mekanisme] ?? data.mekanisme}</p>
                </div>
            </div>
            {!editing && (
                <PanelAlurStatus
                    judul="Alur Kontrak"
                    alat={(
                        <Tooltip title="Log Approval">
                            <span className={KELAS_IKON_LOG_APPROVAL} onClick={() => setLogOpen(true)}>
                                <HiOutlineClipboardList className="text-lg" />
                            </span>
                        </Tooltip>
                    )}
                    tahap={TAHAP_KONTRAK}
                    status={data.status ?? 'draft'}
                    statusLabel={ditolakInternal ? 'Draft — Ditolak' : (KONTRAK_STATUS_LABEL[data.status ?? 'draft'] ?? data.status ?? 'Draft')}
                    kelasIkon={ditolakInternal ? 'bg-red-100 text-red-500 dark:bg-red-500/20 dark:text-red-300' : (KONTRAK_STATUS_CLASS[data.status ?? 'draft'] ?? 'bg-gray-100 text-gray-600')}
                    tahapGagal={ditolakInternal ? 1 : undefined}
                    selesai={data.status === 'selesai'}
                    gagal={data.status === 'batal' ? 'Kontrak ini telah dibatalkan dan tidak bisa diproses lebih lanjut.' : undefined}
                    catatan={ditolakInternal ? [{ warna: 'merah', judul: 'Approval ditolak — perlu revisi', isi: `“${data.alasan_ditolak_internal}”` }] : []}
                    langkah={data.status !== 'batal' ? LANGKAH_KONTRAK[ditolakInternal ? 'draft_ditolak' : (data.status ?? 'draft')] : undefined}
                    aksi={data.status !== 'batal' && (
                        <>
                            {data.status === 'draft' && (
                                <Button size="sm" variant="solid" icon={<HiOutlinePaperAirplane />} onClick={() => setAjukanOpen(true)}>
                                    {ditolakInternal ? 'Ajukan Ulang' : 'Ajukan Approval'}
                                </Button>
                            )}
                            {data.status === 'aktif' && (
                                <Button size="sm" variant="default" icon={<HiOutlineCheckCircle />} onClick={() => setSelesaiOpen(true)}>
                                    Selesaikan Kontrak
                                </Button>
                            )}
                        </>
                    )}
                />
            )}
            <Card>
                {!editing ? (
                    <>
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 font-bold text-xl flex-shrink-0 select-none">
                                    {initial}
                                </div>
                                <div>
                                    <p className="font-semibold text-base text-gray-800 dark:text-gray-100 leading-tight">{vendorName}</p>
                                    <p className="text-sm text-gray-500 mt-1">{MEKANISME_LABEL[data.mekanisme] ?? data.mekanisme}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {data.id_kontrak_induk && (
                                    <span
                                        className="cursor-pointer px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300 dark:hover:bg-indigo-500/30 transition-colors"
                                        onClick={() => router.push(ROUTES.KONTRAK_VENDOR_DETAIL(data.id_kontrak_induk!))}
                                    >
                                        Turunan dari {data.nomor_kontrak_induk || `Kontrak ${data.id_kontrak_induk.slice(0, 8)}`}
                                    </span>
                                )}
                                {adalahPayung && (
                                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
                                        Payung · {data.jumlah_turunan} turunan
                                    </span>
                                )}
                                {data.status === 'aktif' && !data.nomor_po && (
                                    <Button size="sm" variant="default" icon={<HiOutlineDocumentText />}
                                        loading={prosesPo === 'terbit'} onClick={handleTerbitkanPo}>
                                        Terbitkan PO
                                    </Button>
                                )}
                                {poBisaDicetak && (
                                    <Button size="sm" variant="default" icon={<HiOutlineDocumentText />}
                                        loading={prosesPo === 'cetak'} onClick={handleCetakPo}>
                                        Cetak PO
                                    </Button>
                                )}
                                <Tooltip title="Cetak PDF">
                                    <span
                                        className={`cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-300 dark:hover:bg-red-500/30 transition-colors ${downloadingExport ? 'opacity-50 pointer-events-none' : ''}`}
                                        onClick={handleExport}
                                    >
                                        <PiFilePdfDuotone className="text-lg" />
                                    </span>
                                </Tooltip>
                                {data.status !== 'selesai' && (
                                    <Tooltip title="Edit">
                                        <Button variant="solid" size="sm" icon={<HiOutlinePencilAlt />} onClick={() => { setErrorRate(''); setEditing(true) }} />
                                    </Tooltip>
                                )}
                            </div>
                        </div>
                        <div className="my-5 border-t border-gray-100 dark:border-gray-700" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                            {([
                                { label: 'Vendor',            value: vendorName },
                                { label: 'Mekanisme',         value: MEKANISME_LABEL[data.mekanisme] ?? data.mekanisme },
                                { label: 'No. Kontrak',       value: data.nomor_kontrak ?? <span className="text-gray-400">—</span> },
                                { label: 'Proyek',            value: data.nama_proyek ?? <span className="text-gray-400">—</span> },
                                ...(data.nomor_permintaan && data.id_permintaan ? [{
                                    label: 'No. Permintaan',
                                    value: (
                                        <span className="cursor-pointer text-teal-600 dark:text-teal-400 hover:underline"
                                            onClick={() => router.push(ROUTES.PERMINTAAN_VENDOR_DETAIL(data.id_permintaan as string))}>
                                            {data.nomor_permintaan}
                                        </span>
                                    ),
                                }] : []),
                                {
                                    label: 'No. PO',
                                    value: data.nomor_po
                                        ? <>{data.nomor_po}{data.tanggal_po && <span className="text-xs font-normal text-gray-400"> · {dayjs(data.tanggal_po).format('DD/MM/YYYY')}</span>}</>
                                        : <span className="text-gray-400 font-normal">Terbit otomatis saat kontrak aktif</span>,
                                },
                                {
                                    label: 'Nilai Kontrak',
                                    value: data.nilai_kontrak
                                        ? <>{formatRupiah(data.nilai_kontrak)}{nilaiDariUnit && <span className="text-xs font-normal text-gray-400"> · dari harga unit</span>}</>
                                        : <span className="text-gray-400">—</span>,
                                },
                                { label: 'Rate',              value: data.rate ? formatRupiah(data.rate) : <span className="text-gray-400">—</span> },
                                { label: 'Satuan Kontrak',    value: data.satuan ?? <span className="text-gray-400">—</span> },
                                { label: 'PPN',               value: data.ppn_persen ? `${labelPersen(data.ppn_persen)} % · ${formatRupiah(Math.round((data.nilai_kontrak ?? 0) * data.ppn_persen / 100))}` : <span className="text-gray-400">—</span> },
                                { label: 'PPh',               value: data.pph_persen ? `${labelPersen(data.pph_persen)} % · ${formatRupiah(Math.round((data.nilai_kontrak ?? 0) * data.pph_persen / 100))}` : <span className="text-gray-400">—</span> },
                                { label: 'Termin Pembayaran', value: data.termin_pembayaran_hari != null ? `${data.termin_pembayaran_hari} hari` : <span className="text-gray-400">—</span> },
                                { label: 'Jumlah Trip',       value: data.jumlah_trip != null ? `${data.jumlah_trip} trip` : <span className="text-gray-400">—</span> },
                                { label: 'Jumlah Hari',       value: data.jumlah_hari != null ? `${data.jumlah_hari} hari` : <span className="text-gray-400">—</span> },
                                { label: 'Tanggal Mulai',     value: data.tanggal_mulai ?? <span className="text-gray-400">—</span> },
                                { label: 'Tanggal Selesai',   value: data.tanggal_selesai ?? <span className="text-gray-400">—</span> },
                            ]).map(({ label, value }) => (
                                <div key={label}>
                                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
                                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{value}</p>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <>
                        <div className="flex items-center gap-4 mb-5">
                            <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 font-bold text-xl flex-shrink-0 select-none">
                                {initial}
                            </div>
                            <div>
                                <p className="font-semibold text-base text-gray-800 dark:text-gray-100">Edit Kontrak Vendor</p>
                                <p className="text-sm text-gray-500 mt-0.5">Perbarui informasi kontrak di bawah ini</p>
                            </div>
                        </div>
                        <div className="border-t border-gray-100 dark:border-gray-700 mb-5" />
                        <form onSubmit={e => { e.preventDefault(); handleSave() }}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                            <FormItem label="Mekanisme">
                                <Select isSearchable={false} options={MEKANISME_OPTIONS}
                                    value={MEKANISME_OPTIONS.find(o => o.value === form.mekanisme) ?? null}
                                    onChange={opt => setForm(p => ({ ...p, mekanisme: opt?.value as KontrakVendor['mekanisme'] }))} />
                            </FormItem>
                            <FormItem label="No. Kontrak">
                                <Input placeholder="Nomor kontrak" value={form.nomor_kontrak ?? ''}
                                    onChange={e => setForm(p => ({ ...p, nomor_kontrak: e.target.value }))} />
                            </FormItem>
                            <FormItem label="Nilai Kontrak">
                                <Input prefix="Rp" placeholder="0" disabled={nilaiDariUnit}
                                    value={form.nilai_kontrak_str ? formatNum(Number(form.nilai_kontrak_str)) : ''}
                                    onChange={e => setForm(p => ({ ...p, nilai_kontrak_str: e.target.value.replace(/\D/g, '') }))} />
                                {nilaiDariUnit && (
                                    <p className="text-xs text-gray-400 mt-1">Dihitung otomatis dari jumlah harga unit — ubah lewat kolom Harga di tabel unit</p>
                                )}
                            </FormItem>
                            <FormItem label="Rate" asterisk={form.satuan === 'per trip'} invalid={!!errorRate} errorMessage={errorRate}>
                                <Input prefix="Rp" placeholder="0"
                                    value={form.rate_str ? formatNum(Number(form.rate_str)) : ''}
                                    onChange={e => { setErrorRate(''); setForm(p => ({ ...p, rate_str: e.target.value.replace(/\D/g, '') })) }} />
                                {estimasiRate && <p className="text-xs text-gray-400 mt-1">{estimasiRate}</p>}
                                {!estimasiRate && form.satuan !== 'per trip' && <p className="text-xs text-gray-400 mt-1">Opsional — wajib hanya untuk satuan Per Trip</p>}
                            </FormItem>
                            <FormItem label="Satuan Kontrak">
                                <Select isSearchable={false} isClearable placeholder="Pilih satuan..."
                                    options={SATUAN_OPTIONS}
                                    value={SATUAN_OPTIONS.find(o => o.value === form.satuan) ?? null}
                                    onChange={opt => { setErrorRate(''); setForm(p => ({ ...p, satuan: opt?.value ?? null })) }} />
                            </FormItem>
                            <PajakKontrakFields
                                nilaiKontrak={Number(form.nilai_kontrak_str) || 0}
                                ppn={form.ppn_str ?? ''}
                                pph={form.pph_str ?? ''}
                                onPpnChange={v => setForm(p => ({ ...p, ppn_str: v }))}
                                onPphChange={v => setForm(p => ({ ...p, pph_str: v }))} />
                            <FormItem label="Termin Pembayaran">
                                <Input suffix="hari" placeholder="0"
                                    value={form.termin_str ?? ''}
                                    onChange={e => setForm(p => ({ ...p, termin_str: e.target.value.replace(/\D/g, '') }))} />
                            </FormItem>
                            <FormItem label="Jumlah Trip">
                                <Input suffix="trip" placeholder="0"
                                    value={form.jumlah_trip_str ?? ''}
                                    onChange={e => setForm(p => ({ ...p, jumlah_trip_str: e.target.value.replace(/\D/g, '') }))} />
                            </FormItem>
                            <FormItem label="Jumlah Hari">
                                <Input suffix="hari" placeholder="0"
                                    value={form.jumlah_hari_str ?? ''}
                                    onChange={e => setForm(p => ({ ...p, jumlah_hari_str: e.target.value.replace(/\D/g, '') }))} />
                            </FormItem>
                            <FormItem label="Tanggal Mulai">
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.tanggal_mulai ? dayjs(form.tanggal_mulai).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, tanggal_mulai: date ? dayjs(date).format('YYYY-MM-DD') : null }))} />
                            </FormItem>
                            <FormItem label="Tanggal Selesai">
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.tanggal_selesai ? dayjs(form.tanggal_selesai).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, tanggal_selesai: date ? dayjs(date).format('YYYY-MM-DD') : null }))} />
                            </FormItem>
                            <FormItem label="Kontrak Payung (opsional)" className="sm:col-span-2">
                                <Select isSearchable isClearable
                                    isDisabled={adalahPayung || kontrakPayungOptions.length === 0}
                                    placeholder={adalahPayung
                                        ? 'Kontrak ini adalah payung'
                                        : kontrakPayungOptions.length === 0
                                            ? 'Vendor ini belum punya kontrak yang bisa jadi payung'
                                            : 'Pilih kontrak payung...'}
                                    options={kontrakPayungOptions}
                                    value={kontrakPayungOptions.find(o => o.value === form.id_kontrak_induk) ?? null}
                                    onChange={opt => setForm(p => ({ ...p, id_kontrak_induk: opt?.value ?? null }))} />
                                {adalahPayung && (
                                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">Kontrak ini adalah payung — tidak bisa dijadikan turunan kontrak lain.</p>
                                )}
                            </FormItem>
                        </div>
                        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="plain" onClick={() => {
                                setEditing(false)
                                setErrorRate('')
                                setForm(toFormState(data))
                            }}>Kembali</Button>
                            <Button type="submit" variant="solid" loading={saving}>Simpan</Button>
                        </div>
                        </form>
                    </>
                )}
                {!editing && (
                    <div className="flex justify-end mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button type="button" variant="default" icon={<HiArrowLeft />} onClick={() => router.back()}>Kembali</Button>
                    </div>
                )}
            </Card>

            {adalahPayung && (
                <Card>
                    <p className="font-semibold mb-4">Kontrak Turunan ({data.jumlah_turunan})</p>
                    <div className="mb-5">
                        <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-gray-500">Total Nilai Turunan</span>
                            <span className={`font-semibold tabular-nums ${melebihiPlafon ? 'text-red-500' : 'text-gray-700 dark:text-gray-200'}`}>
                                {formatRupiah(totalNilaiTurunan)}{nilaiPayung > 0 ? ` dari ${formatRupiah(nilaiPayung)}` : ''}
                            </span>
                        </div>
                        {nilaiPayung > 0 ? (
                            <>
                                <Progress percent={Math.min(persenPakaiPlafon, 100)} showInfo={false} size="sm"
                                    customColorClass={melebihiPlafon ? 'bg-red-500' : 'bg-emerald-500'} />
                                <p className={`text-xs mt-1 ${melebihiPlafon ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                                    {melebihiPlafon
                                        ? `Melebihi plafon kontrak payung — terpakai ${persenPakaiPlafon}%`
                                        : `${persenPakaiPlafon}% dari plafon kontrak payung terpakai`}
                                </p>
                            </>
                        ) : (
                            <p className="text-xs text-gray-400 mt-1">Kontrak payung ini belum punya nilai kontrak — plafon tidak dapat dihitung, hanya total turunan yang ditampilkan.</p>
                        )}
                    </div>
                    {turunanList.length === 0 ? (
                        <p className="text-sm text-gray-400">Belum ada kontrak turunan.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead>
                                    <tr className="text-left text-gray-400 border-b border-gray-200 dark:border-gray-600">
                                        <th className="py-2 pr-3 font-medium">No. Kontrak</th>
                                        <th className="py-2 pr-3 font-medium">Mekanisme</th>
                                        <th className="py-2 pr-3 font-medium">Periode</th>
                                        <th className="py-2 pr-3 font-medium">Nilai</th>
                                        <th className="py-2 pr-3 font-medium">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {turunanList.map(t => (
                                        <tr key={t.id_kontrak_vendor} className="border-b border-gray-100 dark:border-gray-700">
                                            <td className="py-2.5 pr-3 whitespace-nowrap">
                                                <span className="cursor-pointer font-mono font-semibold text-blue-600 hover:underline"
                                                    onClick={() => router.push(ROUTES.KONTRAK_VENDOR_DETAIL(t.id_kontrak_vendor))}>
                                                    {t.nomor_kontrak || `Kontrak ${t.id_kontrak_vendor.slice(0, 8)}`}
                                                </span>
                                            </td>
                                            <td className="py-2.5 pr-3">{MEKANISME_LABEL[t.mekanisme] ?? t.mekanisme}</td>
                                            <td className="py-2.5 pr-3 whitespace-nowrap">
                                                {t.tanggal_mulai && t.tanggal_selesai
                                                    ? `${dayjs(t.tanggal_mulai).format('DD MMM YYYY')} — ${dayjs(t.tanggal_selesai).format('DD MMM YYYY')}`
                                                    : <span className="text-gray-400">—</span>}
                                            </td>
                                            <td className="py-2.5 pr-3 font-semibold tabular-nums whitespace-nowrap">
                                                {t.nilai_kontrak ? formatRupiah(t.nilai_kontrak) : <span className="text-gray-400">—</span>}
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                {t.status
                                                    ? <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${KONTRAK_STATUS_CLASS[t.status] ?? 'bg-gray-100 text-gray-700'}`}>
                                                        {KONTRAK_STATUS_LABEL[t.status] ?? t.status}
                                                    </span>
                                                    : <span className="text-gray-400">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            )}

            <Card>
                <p className="font-semibold mb-4">Unit & Supir Kontrak Ini</p>
                <div className="flex flex-col gap-6">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">{kontrakPaket ? `Pasangan Unit + Driver (${unitTerikat.length})` : `Unit Disewa (${unitTerikat.length})`}</p>
                            <span className="cursor-pointer text-xs text-blue-600 hover:underline"
                                onClick={() => router.push(`${ROUTES.ARMADA_VENDOR}?id_vendor=${data.id_vendor}`)}>
                                Lihat armada vendor
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <Tooltip title="Unduh Template">
                                <Button type="button" size="sm" variant="default" icon={<HiOutlineDownload />}
                                    loading={downloadingTemplate === 'unit'}
                                    onClick={() => unduhTemplate('unit')} />
                            </Tooltip>
                            <Upload accept=".xlsx" showList={false} uploadLimit={1} onChange={files => pilihFileTimpa('unit', files)}>
                                <Tooltip title="Upload Excel (Timpa)">
                                    <Button type="button" size="sm" variant="default" icon={<HiOutlineUpload />}
                                        loading={uploading === 'unit'} />
                                </Tooltip>
                            </Upload>
                            <Tooltip title={kontrakPaket ? 'Tambah Pasangan' : 'Tambah Unit'}>
                                <Button type="button" size="sm" variant="solid" icon={<HiPlusCircle />}
                                    onClick={() => setDraftUnits(prev => [...prev, emptyTambahUnit()])} />
                            </Tooltip>
                        </div>
                        {unitTerikat.length === 0 && draftUnits.length === 0 ? (
                            <p className="text-sm text-gray-400">Belum ada unit tertaut ke kontrak ini.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-gray-400 border-b border-gray-200 dark:border-gray-600">
                                            <th className="py-2 pr-3 font-medium">Nopol</th>
                                            <th className="py-2 pr-3 font-medium">Merk</th>
                                            <th className="py-2 pr-3 font-medium">Jenis</th>
                                            <th className="py-2 pr-3 font-medium">Kapasitas</th>
                                            {kontrakPaket && <th className="py-2 pr-3 font-medium">Driver</th>}
                                            {kontrakPaket && <th className="py-2 pr-3 font-medium">Telepon</th>}
                                            {kontrakPaket && <th className="py-2 pr-3 font-medium">No. SIM</th>}
                                            <th className="py-2 pr-3 font-medium">Habis STNK</th>
                                            <th className="py-2 pr-3 font-medium">Habis KIR</th>
                                            <th className="py-2 pr-3 font-medium text-right">Harga</th>
                                            <th className="py-2 font-medium text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {unitTerikat.map(u => unitEdit?.id_armada_vendor === u.id_armada_vendor ? (
                                            <tr key={u.id_armada_vendor} className="border-b border-gray-100 dark:border-gray-700 bg-amber-50/40 dark:bg-amber-500/5 align-top">
                                                <td className="py-2 pr-3 min-w-32">
                                                    <Input size="sm" value={unitForm.nopol} invalid={!!tambahErrors.nopol}
                                                        onChange={e => setUnitForm(p => ({ ...p, nopol: e.target.value }))} />
                                                    {tambahErrors.nopol && <p className="text-xs text-red-500 mt-0.5">{tambahErrors.nopol}</p>}
                                                </td>
                                                <td className="py-2 pr-3 min-w-28">
                                                    <Input size="sm" value={unitForm.merk}
                                                        onChange={e => setUnitForm(p => ({ ...p, merk: e.target.value }))} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-40">
                                                    <Select size="sm" isSearchable isClearable placeholder="Pilih jenis..."
                                                        options={jenisOptions}
                                                        menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                                                        styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                                        value={jenisOptions.find(o => o.value === unitForm.id_jenis_kendaraan) ?? null}
                                                        onChange={opt => setUnitForm(p => ({ ...p, ...pilihJenis(opt?.value ?? '') }))} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-28">
                                                    <Input size="sm" value={unitForm.kapasitas}
                                                        onChange={e => setUnitForm(p => ({ ...p, kapasitas: e.target.value }))} />
                                                </td>
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-48">
                                                        <Select size="sm" isSearchable isClearable placeholder="Pilih driver / kosong = lepas"
                                                            options={opsiDriver(unitEdit?.id_supir_vendor_default ?? undefined)}
                                                            menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                                                            styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                                            value={unitForm.mode_driver === 'baru'
                                                                ? { value: DRIVER_BARU, label: '+ Driver baru…' }
                                                                : opsiDriver(unitEdit?.id_supir_vendor_default ?? undefined).find(o => o.value === unitForm.id_supir_vendor_default) ?? null}
                                                            onChange={opt => setUnitForm(p => ({ ...p, ...(opt ? pilihDriver(opt.value) : { mode_driver: 'ada', id_supir_vendor_default: '', driver_nama: '', driver_telepon: '', driver_no_sim: '' }) }))} />
                                                        {unitForm.mode_driver === 'baru' && (
                                                            <Input size="sm" className="mt-1" placeholder="Nama driver baru *" value={unitForm.driver_nama}
                                                                onChange={e => setUnitForm(p => ({ ...p, driver_nama: e.target.value }))} />
                                                        )}
                                                    </td>
                                                )}
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-28">
                                                        <Input size="sm" value={unitForm.driver_telepon} disabled={unitForm.mode_driver !== 'baru'}
                                                            onChange={e => setUnitForm(p => ({ ...p, driver_telepon: e.target.value }))} />
                                                    </td>
                                                )}
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-28">
                                                        <Input size="sm" value={unitForm.driver_no_sim} disabled={unitForm.mode_driver !== 'baru'}
                                                            onChange={e => setUnitForm(p => ({ ...p, driver_no_sim: e.target.value }))} />
                                                    </td>
                                                )}
                                                <td className="py-2 pr-3 min-w-36">
                                                    <DatePicker size="sm" inputFormat="DD/MM/YYYY"
                                                        value={unitForm.masa_berlaku_stnk ? dayjs(unitForm.masa_berlaku_stnk).toDate() : null}
                                                        onChange={date => setUnitForm(p => ({ ...p, masa_berlaku_stnk: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                                                    {tambahErrors.stnk && <p className="text-xs text-red-500 mt-0.5">{tambahErrors.stnk}</p>}
                                                </td>
                                                <td className="py-2 pr-3 min-w-36">
                                                    <DatePicker size="sm" inputFormat="DD/MM/YYYY"
                                                        value={unitForm.masa_berlaku_kir ? dayjs(unitForm.masa_berlaku_kir).toDate() : null}
                                                        onChange={date => setUnitForm(p => ({ ...p, masa_berlaku_kir: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                                                    {tambahErrors.kir && <p className="text-xs text-red-500 mt-0.5">{tambahErrors.kir}</p>}
                                                </td>
                                                <td className="py-2 pr-3 min-w-36">
                                                    <Input size="sm" prefix="Rp" placeholder="0" invalid={!!tambahErrors.harga}
                                                        value={unitForm.harga ? formatNum(Number(unitForm.harga)) : ''}
                                                        onChange={e => setUnitForm(p => ({ ...p, harga: e.target.value.replace(/\D/g, '').slice(0, 12) }))} />
                                                    {tambahErrors.harga && <p className="text-xs text-red-500 mt-0.5">{tambahErrors.harga}</p>}
                                                </td>
                                                <td className="py-2 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button type="button" size="xs" variant="solid" loading={menyimpanTambah}
                                                            onClick={simpanTambahUnit}>
                                                            Simpan
                                                        </Button>
                                                        <Button type="button" size="xs" variant="plain" onClick={tutupDialogTambah}>Kembali</Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            <tr key={u.id_armada_vendor} className="border-b border-gray-100 dark:border-gray-700">
                                                <td className="py-2.5 pr-3 whitespace-nowrap">
                                                    <p className="font-mono font-semibold">{u.nopol}</p>
                                                    {u.status_operasional && <div className="mt-1"><StatusOperasionalUnitTag status={u.status_operasional} /></div>}
                                                </td>
                                                <td className="py-2.5 pr-3">{u.merk ?? '—'}</td>
                                                <td className="py-2.5 pr-3">{u.jenis ?? u.nama_jenis_kendaraan ?? '—'}</td>
                                                <td className="py-2.5 pr-3">{u.kapasitas ?? '—'}</td>
                                                {kontrakPaket && (
                                                    <td className="py-2.5 pr-3">
                                                        {driverDariUnit(u)
                                                            ? <span className="text-emerald-600 dark:text-emerald-400">{driverDariUnit(u)!.nama}</span>
                                                            : <span className="text-amber-500">Belum ada driver</span>}
                                                    </td>
                                                )}
                                                {kontrakPaket && <td className="py-2.5 pr-3">{driverDariUnit(u)?.telepon ?? '—'}</td>}
                                                {kontrakPaket && <td className="py-2.5 pr-3">{driverDariUnit(u)?.no_sim ?? '—'}</td>}
                                                <td className="py-2.5 pr-3 whitespace-nowrap">{u.masa_berlaku_stnk ? dayjs(u.masa_berlaku_stnk).format('DD/MM/YYYY') : '—'}</td>
                                                <td className="py-2.5 pr-3 whitespace-nowrap">{u.masa_berlaku_kir ? dayjs(u.masa_berlaku_kir).format('DD/MM/YYYY') : '—'}</td>
                                                <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                                                    {(u.harga_kontrak ?? 0) > 0 ? formatRupiah(u.harga_kontrak as number) : <span className="text-gray-400">—</span>}
                                                </td>
                                                <td className="py-2.5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <span className="cursor-pointer inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30 transition-colors"
                                                            title="Edit unit"
                                                            onClick={() => bukaEditUnit(u)}>
                                                            <HiOutlinePencilAlt className="text-base" />
                                                        </span>
                                                        <span className="cursor-pointer inline-flex items-center justify-center w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-500/30 transition-colors"
                                                            title="Hapus dari kontrak"
                                                            onClick={() => setHapusUnit(u)}>
                                                            <HiOutlineTrash className="text-base" />
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {draftUnits.map((row, i) => (
                                            <tr key={`draft-${i}`} className="border-b border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50/40 dark:bg-blue-500/5 align-top">
                                                <td className="py-2 pr-3 min-w-32">
                                                    <Input size="sm" placeholder="Nopol *" value={row.nopol} invalid={!!draftErrors[i]}
                                                        onChange={e => ubahDraftUnit(i, { nopol: e.target.value })} />
                                                    {draftErrors[i] && <p className="text-xs text-red-500 mt-0.5">{draftErrors[i]}</p>}
                                                </td>
                                                <td className="py-2 pr-3 min-w-28">
                                                    <Input size="sm" placeholder="Merk" value={row.merk}
                                                        onChange={e => ubahDraftUnit(i, { merk: e.target.value })} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-40">
                                                    <Select size="sm" isSearchable isClearable placeholder="Pilih jenis..."
                                                        options={jenisOptions}
                                                        menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                                                        styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                                        value={jenisOptions.find(o => o.value === row.id_jenis_kendaraan) ?? null}
                                                        onChange={opt => ubahDraftUnit(i, pilihJenis(opt?.value ?? ''))} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-28">
                                                    <Input size="sm" placeholder="Kapasitas" value={row.kapasitas}
                                                        onChange={e => ubahDraftUnit(i, { kapasitas: e.target.value })} />
                                                </td>
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-48">
                                                        <Select size="sm" isSearchable isClearable placeholder="Pilih driver..."
                                                            options={opsiDriver()}
                                                            menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                                                            styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                                            value={row.mode_driver === 'baru'
                                                                ? { value: DRIVER_BARU, label: '+ Driver baru…' }
                                                                : opsiDriver().find(o => o.value === row.id_supir_vendor_default) ?? null}
                                                            onChange={opt => ubahDraftUnit(i, opt ? pilihDriver(opt.value) : { mode_driver: 'ada', id_supir_vendor_default: '', driver_nama: '', driver_telepon: '', driver_no_sim: '' })} />
                                                        {row.mode_driver === 'baru' && (
                                                            <Input size="sm" className="mt-1" placeholder="Nama driver baru *" value={row.driver_nama}
                                                                onChange={e => ubahDraftUnit(i, { driver_nama: e.target.value })} />
                                                        )}
                                                    </td>
                                                )}
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-28">
                                                        <Input size="sm" placeholder="Telepon" value={row.driver_telepon} disabled={row.mode_driver !== 'baru'}
                                                            onChange={e => ubahDraftUnit(i, { driver_telepon: e.target.value })} />
                                                    </td>
                                                )}
                                                {kontrakPaket && (
                                                    <td className="py-2 pr-3 min-w-28">
                                                        <Input size="sm" placeholder="No. SIM" value={row.driver_no_sim} disabled={row.mode_driver !== 'baru'}
                                                            onChange={e => ubahDraftUnit(i, { driver_no_sim: e.target.value })} />
                                                    </td>
                                                )}
                                                <td className="py-2 pr-3 min-w-36">
                                                    <DatePicker size="sm" inputFormat="DD/MM/YYYY" placeholder="Habis STNK *"
                                                        value={row.masa_berlaku_stnk ? dayjs(row.masa_berlaku_stnk).toDate() : null}
                                                        onChange={date => ubahDraftUnit(i, { masa_berlaku_stnk: date ? dayjs(date).format('YYYY-MM-DD') : '' })} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-36">
                                                    <DatePicker size="sm" inputFormat="DD/MM/YYYY" placeholder="Habis KIR *"
                                                        value={row.masa_berlaku_kir ? dayjs(row.masa_berlaku_kir).toDate() : null}
                                                        onChange={date => ubahDraftUnit(i, { masa_berlaku_kir: date ? dayjs(date).format('YYYY-MM-DD') : '' })} />
                                                </td>
                                                <td className="py-2 pr-3 min-w-36">
                                                    <Input size="sm" prefix="Rp" placeholder={nilaiDariUnit ? 'Harga *' : 'Harga'}
                                                        value={row.harga ? formatNum(Number(row.harga)) : ''}
                                                        onChange={e => ubahDraftUnit(i, { harga: e.target.value.replace(/\D/g, '').slice(0, 12) })} />
                                                </td>
                                                <td className="py-2 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button type="button" size="xs" variant="solid" loading={menyimpanDraft === i}
                                                            onClick={() => simpanDraftUnit(i)}>
                                                            Simpan
                                                        </Button>
                                                        <Button type="button" size="xs" variant="plain" onClick={() => hapusDraftUnit(i)}>Kembali</Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {unitBerharga > 0 && (
                                    <p className="text-sm text-right mt-3">
                                        <span className="text-gray-500">Total harga unit: </span>
                                        <span className="font-semibold">{formatRupiah(totalHargaUnit)}</span>
                                        {nilaiDariUnit
                                            ? <span className="text-xs text-gray-400"> — menjadi nilai kontrak</span>
                                            : <span className="text-xs text-amber-600 dark:text-amber-400"> — {formatNum(unitTerikat.length - unitBerharga)} unit belum berharga, nilai kontrak masih diisi manual</span>}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    {kontrakPaket && driverCadangan.length > 0 && (
                    <div className="pt-5 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">Driver Cadangan ({driverCadangan.length})</p>
                            <span className="cursor-pointer text-xs text-blue-600 hover:underline"
                                onClick={() => router.push(`${ROUTES.SUPIR_VENDOR}?id_vendor=${data.id_vendor}`)}>
                                Lihat supir vendor
                            </span>
                        </div>
                        <p className="text-xs text-gray-400 mb-3">Driver kontrak ini yang belum terpasang ke unit manapun — pilih di kolom Driver saat menambah/mengedit unit, atau sebagai pengganti saat penugasan</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {driverCadangan.map(s => (
                                <div key={s.id_supir_vendor}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-gray-200 dark:border-gray-600 px-3 py-2">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold truncate">{s.nama}</p>
                                        <p className="text-xs text-gray-400 truncate">{s.telepon ?? '—'}{s.no_sim ? ` · SIM ${s.no_sim}` : ''}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    )}
                </div>
            </Card>

            <Dialog isOpen={dialogTambah === 'supir'} width={480}
                onRequestClose={tutupDialogTambah} onClose={tutupDialogTambah}>
                <h5 className="text-base font-semibold mb-1">Tambah Supir ke Kontrak</h5>
                <p className="text-sm text-gray-500 mb-4">Supir baru dari {vendorName} yang langsung tertaut ke kontrak ini</p>
                <form onSubmit={e => { e.preventDefault(); simpanTambahSupir() }}>
                    <div className="grid grid-cols-1 gap-y-1">
                        <FormItem label="Nama" asterisk invalid={!!tambahErrors.nama} errorMessage={tambahErrors.nama}>
                            <Input placeholder="Nama lengkap supir" value={supirForm.nama} invalid={!!tambahErrors.nama}
                                onChange={e => setSupirForm(p => ({ ...p, nama: e.target.value }))} />
                        </FormItem>
                        <FormItem label="Telepon">
                            <Input placeholder="08xxxxxxxxxx" value={supirForm.telepon}
                                onChange={e => setSupirForm(p => ({ ...p, telepon: e.target.value }))} />
                        </FormItem>
                        <FormItem label="No SIM">
                            <Input placeholder="Nomor SIM" value={supirForm.no_sim}
                                onChange={e => setSupirForm(p => ({ ...p, no_sim: e.target.value }))} />
                        </FormItem>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button type="button" variant="plain" onClick={tutupDialogTambah}>Kembali</Button>
                        <Button type="submit" variant="solid" loading={menyimpanTambah}>Simpan</Button>
                    </div>
                </form>
            </Dialog>

            <ConfirmDialog
                isOpen={!!hapusUnit}
                type="danger"
                title="Hapus unit dari kontrak?"
                confirmText="Ya, Hapus"
                cancelText="Batal"
                confirmButtonProps={{
                    loading: menghapusUnit,
                    customColorClass: () => 'bg-red-500 hover:bg-red-600 active:bg-red-700 text-white border-red-500',
                }}
                onClose={() => setHapusUnit(null)}
                onCancel={() => setHapusUnit(null)}
                onConfirm={jalankanHapusUnit}
            >
                <p className="text-sm">
                    Unit <span className="font-semibold font-mono">{hapusUnit?.nopol}</span> akan dihapus dari kontrak ini.
                    Riwayat penugasannya tetap tersimpan; unit yang masih dipakai penugasan aktif akan ditolak sistem.
                    {data.status === 'aktif' && (
                        <span className="block mt-2 text-amber-600 dark:text-amber-400">
                            Kontrak ini berstatus Aktif — komposisi unit berubah, kontrak akan turun ke Draft dan wajib approval ulang.
                        </span>
                    )}
                    {data.status === 'menunggu_approval' && (
                        <span className="block mt-2 text-amber-600 dark:text-amber-400">
                            Kontrak ini sedang Menunggu Approval — pengajuan akan ditarik dan kontrak kembali ke Draft.
                        </span>
                    )}
                </p>
            </ConfirmDialog>

            <ConfirmDialog
                isOpen={!!timpaKonfirmasi}
                type="warning"
                title={`Timpa daftar ${timpaKonfirmasi?.jenis === 'unit' ? 'unit' : 'supir'} kontrak ini?`}
                confirmText="Ya, Timpa"
                cancelText="Batal"
                confirmButtonProps={{ loading: uploading !== '' }}
                onClose={() => setTimpaKonfirmasi(null)}
                onCancel={() => setTimpaKonfirmasi(null)}
                onConfirm={jalankanTimpa}
            >
                <p className="text-sm">
                    Daftar {timpaKonfirmasi?.jenis === 'unit' ? 'unit' : 'supir'} kontrak ini akan disamakan dengan isi excel:
                    data yang cocok diperbarui, baris baru ditambahkan, dan yang tidak ada di excel akan dihapus dari kontrak.
                    {data.status === 'aktif' && timpaKonfirmasi?.jenis === 'unit' && (
                        <span className="block mt-2 text-amber-600 dark:text-amber-400">
                            Kontrak ini berstatus Aktif — bila ada unit yang bertambah atau terhapus, kontrak akan turun ke Draft dan wajib approval ulang.
                        </span>
                    )}
                    {data.status === 'menunggu_approval' && timpaKonfirmasi?.jenis === 'unit' && (
                        <span className="block mt-2 text-amber-600 dark:text-amber-400">
                            Kontrak ini sedang Menunggu Approval — bila ada unit yang bertambah atau terhapus, pengajuan akan ditarik dan kontrak kembali ke Draft.
                        </span>
                    )}
                </p>
            </ConfirmDialog>

            <Dialog isOpen={!!daftarGagal} width={520}
                onRequestClose={() => setDaftarGagal(null)} onClose={() => setDaftarGagal(null)}>
                <h5 className="text-base font-semibold mb-4">Baris Gagal — {daftarGagal?.judul}</h5>
                <div className="max-h-80 overflow-y-auto flex flex-col gap-2">
                    {daftarGagal?.daftar.map((g, idx) => (
                        <p key={idx} className="text-sm text-gray-600 dark:text-gray-300">
                            <span className="font-semibold">{g.label}:</span>{' '}
                            <span className="text-red-500">{g.alasan}</span>
                        </p>
                    ))}
                </div>
                <div className="flex justify-end mt-6">
                    <Button variant="solid" onClick={() => setDaftarGagal(null)}>Tutup</Button>
                </div>
            </Dialog>

            <ConfirmDialog
                isOpen={selesaiOpen}
                type="info"
                title="Selesaikan Kontrak"
                confirmText="Ya, Selesaikan"
                cancelText="Batal"
                confirmButtonProps={{ loading: menyelesaikan }}
                onClose={() => setSelesaiOpen(false)}
                onCancel={() => setSelesaiOpen(false)}
                onConfirm={handleSelesaikan}
            >
                <p className="text-sm">
                    Kontrak <span className="font-semibold">{data.nomor_kontrak || `Kontrak ${data.id_kontrak_vendor.slice(0, 8)}`}</span> akan ditandai selesai.
                    Unit dan supir vendor dalam kontrak ini tidak lagi bisa ditugaskan ke proyek. Lanjutkan?
                </p>
            </ConfirmDialog>

            <LogApprovalDialog
                isOpen={logOpen}
                onClose={() => setLogOpen(false)}
                kode="kontrak_vendor"
                idReferensi={id}
                emptyMessage="Belum ada pengajuan approval untuk kontrak ini — ajukan dari tombol Ajukan Approval."
            />

            <AjukanApprovalDialog
                isOpen={ajukanOpen}
                onClose={() => setAjukanOpen(false)}
                kode="kontrak_vendor"
                idReferensi={id}
                nomor={data.nomor_kontrak}
                onAjukan={async () => {
                    const updated = await kontrakVendorService.ajukanApproval(id)
                    setData(updated)
                    setForm(toFormState(updated))
                }}
                onSukses={() => { }}
            />
        </div>
    )
}