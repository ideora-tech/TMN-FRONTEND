'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, Button, Dialog, FormItem, Input, Upload, Tooltip, toast, Notification } from '@/components/ui'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import Select from '@/components/ui/Select'
import DatePicker from '@/components/ui/DatePicker'
import dayjs from 'dayjs'
import { HiArrowLeft, HiPlusCircle, HiOutlineTrash, HiOutlineDownload, HiOutlineUpload } from 'react-icons/hi'
import axios from 'axios'
import { parseApiError } from '@/utils/error.util'
import { formatNum, formatRupiah } from '@/utils/formatNumber'
import { ROUTES } from '@/constants/route.constant'
import PajakKontrakFields, { persenAtauNull } from '../PajakKontrakFields'
import { API_ENDPOINTS } from '@/constants/api.constant'
import { kontrakVendorService, KontrakVendor, KontrakUnitInput, KontrakSupirInput, BarisGagal } from '@/services/kontrak-vendor.service'
import { permintaanVendorService, PermintaanVendor, ringkasanJenisDiminta } from '@/services/permintaan-vendor.service'
import { Vendor } from '@/services/vendor.service'
import { jenisKendaraanService, JenisKendaraan } from '@/services/jenis-kendaraan.service'
import { projectService } from '@/services/project.service'
import { armadaVendorService, ArmadaVendor } from '@/services/armadaVendor.service'
import StatusOperasionalUnitTag from '@/components/shared/StatusOperasionalUnitTag'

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

type UnitRow = {
    nopol: string; merk: string; jenis: string; id_jenis_kendaraan: string
    tahun: string; kapasitas: string; masa_berlaku_stnk: string; masa_berlaku_kir: string
    harga: string
    supir_index: string
    driver_nama: string; driver_telepon: string; driver_no_sim: string
    // Terisi bila baris berasal dari unit lama vendor (dimuat otomatis saat vendor dipilih)
    unit_lama?: Pick<ArmadaVendor, 'id_armada_vendor' | 'nama_supir_default' | 'nomor_kontrak_terikat' | 'status_operasional'> & {
        // true = unit masih terikat kontrak berjalan → datanya disalin, kontrak lama tetap memegang unitnya
        disalin: boolean
    }
}
type SupirRow = { nama: string; telepon: string; no_sim: string }

const emptyUnitRow = (): UnitRow => ({
    nopol: '', merk: '', jenis: '', id_jenis_kendaraan: '',
    tahun: '', kapasitas: '', masa_berlaku_stnk: '', masa_berlaku_kir: '',
    harga: '',
    supir_index: '',
    driver_nama: '', driver_telepon: '', driver_no_sim: '',
})
const emptySupirRow = (): SupirRow => ({ nama: '', telepon: '', no_sim: '' })

const unitInputKeRow = (u: KontrakUnitInput): UnitRow => ({
    nopol: u.nopol ?? '',
    merk: u.merk ?? '',
    jenis: u.jenis ?? '',
    id_jenis_kendaraan: u.id_jenis_kendaraan ?? '',
    tahun: u.tahun != null ? String(u.tahun) : '',
    kapasitas: u.kapasitas ?? '',
    masa_berlaku_stnk: u.masa_berlaku_stnk ?? '',
    masa_berlaku_kir: u.masa_berlaku_kir ?? '',
    harga: u.harga_kontrak != null && u.harga_kontrak > 0 ? String(Math.round(u.harga_kontrak)) : '',
    supir_index: '',
    driver_nama: '', driver_telepon: '', driver_no_sim: '',
})
const unitLamaKeRow = (u: ArmadaVendor): UnitRow => ({
    nopol: u.nopol,
    merk: u.merk ?? '',
    jenis: u.jenis ?? '',
    id_jenis_kendaraan: u.id_jenis_kendaraan ?? '',
    tahun: u.tahun != null ? String(u.tahun) : '',
    kapasitas: u.kapasitas ?? '',
    masa_berlaku_stnk: u.masa_berlaku_stnk ?? '',
    masa_berlaku_kir: u.masa_berlaku_kir ?? '',
    harga: u.harga_kontrak != null && u.harga_kontrak > 0 ? String(Math.round(u.harga_kontrak)) : '',
    supir_index: '',
    driver_nama: '', driver_telepon: '', driver_no_sim: '',
    unit_lama: {
        id_armada_vendor: u.id_armada_vendor,
        nama_supir_default: u.nama_supir_default,
        nomor_kontrak_terikat: u.nomor_kontrak_terikat,
        status_operasional: u.status_operasional,
        disalin: !u.bebas_kontrak,
    },
})

const supirInputKeRow = (s: KontrakSupirInput): SupirRow => ({
    nama: s.nama ?? '',
    telepon: s.telepon ?? '',
    no_sim: s.no_sim ?? '',
})

// Supir cadangan disembunyikan sementara — ubah ke true untuk menampilkan lagi
const TAMPILKAN_SUPIR_CADANGAN = false

export default function KontrakVendorBaruPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const idPermintaan = searchParams.get('id_permintaan')
    const [permintaanAsal, setPermintaanAsal] = useState<PermintaanVendor | null>(null)
    const [form, setForm] = useState({
        id_vendor: '', mekanisme: 'unit_only', nilai_kontrak: '',
        nomor_kontrak: '', jenis_layanan: '', rate: '', satuan: '',
        ppn_persen: '', pph_persen: '', termin_pembayaran_hari: '', jumlah_trip: '', jumlah_hari: '',
        tanggal_mulai: '', tanggal_selesai: '', id_proyek: '',
    })
    const [proyekOptions, setProyekOptions] = useState<{ value: string; label: string }[]>([])
    const [loading, setLoading] = useState(false)
    const [errors, setErrors]   = useState<Record<string, string>>({})
    const [vendorOptions, setVendorOptions] = useState<{ value: string; label: string }[]>([])
    const [jenisKendaraanOptions, setJenisKendaraanOptions] = useState<{ value: string; label: string }[]>([])
    const [unitRows, setUnitRows]   = useState<UnitRow[]>([])
    const [supirRows, setSupirRows] = useState<SupirRow[]>([])
    const [salinDari, setSalinDari] = useState('')
    const [kontrakLamaOptions, setKontrakLamaOptions] = useState<{ value: string; label: string }[]>([])
    const [kontrakVendorList, setKontrakVendorList] = useState<KontrakVendor[]>([])
    const [idKontrakInduk, setIdKontrakInduk] = useState('')
    const [downloadingTemplate, setDownloadingTemplate] = useState<'' | 'unit' | 'supir'>('')
    const [parsing, setParsing] = useState<'' | 'unit' | 'supir'>('')
    const [parseGagal, setParseGagal] = useState<{ judul: string; daftar: BarisGagal[] } | null>(null)
    const [hapusSemuaTarget, setHapusSemuaTarget] = useState<'unit' | 'supir' | null>(null)
    const [memuatUnitLama, setMemuatUnitLama] = useState(false)

    const pakaiSupir = form.mekanisme !== 'unit_only'

    useEffect(() => {
        if (!idPermintaan) return
        permintaanVendorService.get(idPermintaan)
            .then(p => {
                setPermintaanAsal(p)
                setForm(prev => ({
                    ...prev,
                    mekanisme: p.mekanisme || prev.mekanisme,
                    tanggal_mulai: p.periode_dari ?? prev.tanggal_mulai,
                    tanggal_selesai: p.periode_sampai ?? prev.tanggal_selesai,
                    id_proyek: p.id_proyek ?? prev.id_proyek,
                }))
            })
            .catch(err => toast.push(<Notification type="danger" title={parseApiError(err)} />))
    }, [idPermintaan])

    useEffect(() => {
        axios.get(API_ENDPOINTS.VENDOR, { params: { limit: 999 } })
            .then(r => setVendorOptions((r.data.data as Vendor[]).map(v => ({ value: v.id_vendor, label: v.nama_vendor }))))
            .catch(() => {})
        jenisKendaraanService.list(1, 100)
            .then(res => setJenisKendaraanOptions(res.data.map((j: JenisKendaraan) => ({ value: j.id_jenis_kendaraan, label: j.nama_jenis }))))
            .catch(() => {})
        projectService.list(1, 200)
            .then(res => setProyekOptions(res.data.map(p => ({ value: p.id_proyek, label: p.nama_proyek }))))
            .catch(() => {})
    }, [])

    useEffect(() => {
        setSalinDari('')
        setKontrakLamaOptions([])
        setKontrakVendorList([])
        setIdKontrakInduk('')
        if (!form.id_vendor) return
        kontrakVendorService.list(1, { id_vendor: form.id_vendor, limit: '200' })
            .then(res => {
                setKontrakVendorList(res.data)
                setKontrakLamaOptions(res.data.map(k => ({
                    value: k.id_kontrak_vendor,
                    label: `${k.nomor_kontrak || `Kontrak ${k.id_kontrak_vendor.slice(0, 8)}`} — ${MEKANISME_LABEL[k.mekanisme] ?? k.mekanisme}`,
                })))
            })
            .catch(() => {})
    }, [form.id_vendor])

    // Unit aktif milik vendor terpilih langsung dimuat ke daftar unit. Unit yang bebas
    // kontrak diambil alih kontrak ini; unit yang masih terikat kontrak berjalan DISALIN
    // (kontrak lama tetap memegang unitnya). Hapus baris yang tidak ikut kontrak baru.
    useEffect(() => {
        setUnitRows(prev => prev.filter(r => !r.unit_lama))
        if (!form.id_vendor) return
        let batal = false
        setMemuatUnitLama(true)
        armadaVendorService.list(1, 500, form.id_vendor)
            .then(res => {
                if (batal) return
                const aktif = res.data.filter(u => u.aktif)
                setUnitRows(prev => {
                    const manual = prev.filter(r => !r.unit_lama)
                    const nopolManual = new Set(manual.map(r => r.nopol.trim().toUpperCase()))
                    return [...aktif.filter(u => !nopolManual.has(u.nopol.trim().toUpperCase())).map(unitLamaKeRow), ...manual]
                })
            })
            .catch(err => { if (!batal) toast.push(<Notification type="danger" title={parseApiError(err)} />) })
            .finally(() => { if (!batal) setMemuatUnitLama(false) })
        return () => { batal = true }
    }, [form.id_vendor])

    const kontrakPayungOptions = kontrakVendorList
        .filter(k => !k.id_kontrak_induk)
        .map(k => ({
            value: k.id_kontrak_vendor,
            label: `${k.nomor_kontrak || `Kontrak ${k.id_kontrak_vendor.slice(0, 8)}`} — ${MEKANISME_LABEL[k.mekanisme] ?? k.mekanisme}`,
        }))

    const ubahUnitRow = (i: number, patch: Partial<UnitRow>) =>
        setUnitRows(prev => prev.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))
    const ubahSupirRow = (i: number, patch: Partial<SupirRow>) =>
        setSupirRows(prev => prev.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))

    const unduhTemplate = async (jenis: 'unit' | 'supir') => {
        setDownloadingTemplate(jenis)
        try {
            const res = await axios.get(
                jenis === 'unit'
                    ? (pakaiSupir ? API_ENDPOINTS.KONTRAK_VENDOR_TEMPLATE_PASANGAN : API_ENDPOINTS.KONTRAK_VENDOR_TEMPLATE_UNIT)
                    : API_ENDPOINTS.SUPIR_VENDOR_IMPORT_TEMPLATE,
                { responseType: 'blob' },
            )
            const href = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = href
            link.download = jenis === 'unit'
                ? (pakaiSupir ? 'template-import-pasangan-unit-driver.xlsx' : 'template-import-unit-kontrak.xlsx')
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

    const umumkanHasilParse = (judul: string, masuk: number, gagal: BarisGagal[]) => {
        toast.push(
            <Notification type={gagal.length > 0 ? 'warning' : 'success'}
                title={`${masuk} baris masuk, ${gagal.length} gagal`} />,
        )
        if (gagal.length > 0) setParseGagal({ judul, daftar: gagal })
    }

    const uploadExcelUnit = async (files: File[]) => {
        const file = files[0]
        if (!file) return
        setParsing('unit')
        try {
            if (pakaiSupir) {
                const hasil = await kontrakVendorService.parsePasangan(file)
                setUnitRows(hasil.baris_valid.map(b => ({
                    ...unitInputKeRow(b),
                    driver_nama: b.driver_nama ?? '',
                    driver_telepon: b.driver_telepon ?? '',
                    driver_no_sim: b.driver_no_sim ?? '',
                })))
                umumkanHasilParse('Pasangan Unit + Driver', hasil.baris_valid.length, hasil.baris_gagal)
            } else {
                const hasil = await kontrakVendorService.parseUnit(file)
                setUnitRows(hasil.baris_valid.map(unitInputKeRow))
                umumkanHasilParse('Unit Disewa', hasil.baris_valid.length, hasil.baris_gagal)
            }
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setParsing('')
        }
    }

    const uploadExcelSupir = async (files: File[]) => {
        const file = files[0]
        if (!file) return
        setParsing('supir')
        try {
            const hasil = await kontrakVendorService.parseSupir(file)
            setSupirRows(hasil.baris_valid.map(supirInputKeRow))
            umumkanHasilParse('Supir dari Vendor', hasil.baris_valid.length, hasil.baris_gagal)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setParsing('')
        }
    }

    const handleHapusSemua = () => {
        if (hapusSemuaTarget === 'unit') setUnitRows([])
        if (hapusSemuaTarget === 'supir') setSupirRows([])
        setHapusSemuaTarget(null)
    }

    const rateWajib = form.satuan === 'per trip'

    const jumlahUnitBerharga = unitRows.filter(u => Number(u.harga) > 0).length
    const nilaiDariUnit = unitRows.length > 0 && jumlahUnitBerharga === unitRows.length
    const totalHargaUnit = unitRows.reduce((total, u) => total + (Number(u.harga) || 0), 0)
    const nilaiKontrakEfektif = nilaiDariUnit ? String(totalHargaUnit) : form.nilai_kontrak

    const estimasiRate = (() => {
        const rate = Number(form.rate)
        if (!form.rate || !rate) return null
        if (form.satuan === 'per trip' && form.jumlah_trip) return `Estimasi: rate × ${form.jumlah_trip} trip = Rp ${formatNum(rate * Number(form.jumlah_trip))}`
        if (form.satuan === 'per hari' && form.jumlah_hari) return `Estimasi: rate × ${form.jumlah_hari} hari = Rp ${formatNum(rate * Number(form.jumlah_hari))}`
        return null
    })()

    const validate = () => {
        const e: Record<string, string> = {}
        if (!form.id_vendor) e.id_vendor = 'Vendor wajib dipilih'
        if (!nilaiKontrakEfektif) e.nilai_kontrak = 'Nilai kontrak wajib diisi'
        if (rateWajib && !(Number(form.rate) > 0)) e.rate = 'Rate wajib diisi untuk satuan Per Trip'
        else if (form.rate && nilaiKontrakEfektif && Number(form.rate) > Number(nilaiKontrakEfektif)) e.rate = 'Rate tidak boleh lebih besar dari nilai kontrak'
        if (!form.satuan) e.satuan = 'Satuan kontrak wajib dipilih'
        if (!form.tanggal_mulai) e.tanggal_mulai = 'Tanggal mulai wajib diisi'
        if (!form.tanggal_selesai) e.tanggal_selesai = 'Tanggal selesai wajib diisi'
        unitRows.forEach((u, i) => {
            if (!u.nopol.trim()) e[`unit_${i}_nopol`] = 'Nopol wajib diisi'
            if (!u.masa_berlaku_stnk) e[`unit_${i}_stnk`] = 'Habis masa berlaku STNK wajib diisi'
            if (!u.masa_berlaku_kir) e[`unit_${i}_kir`] = 'Habis masa berlaku KIR wajib diisi'
            if (jumlahUnitBerharga > 0 && !(Number(u.harga) > 0)) e[`unit_${i}_harga`] = 'Harga wajib diisi — unit lain sudah diberi harga'
        })
        if (pakaiSupir) supirRows.forEach((s, i) => { if (!s.nama.trim()) e[`supir_${i}_nama`] = 'Nama wajib diisi' })
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSubmit = async () => {
        if (!validate()) {
            toast.push(<Notification type="danger" title="Periksa kembali data yang belum lengkap" />)
            window.scrollTo({ top: 0, behavior: 'smooth' })
            return
        }
        setLoading(true)
        try {
            const dibuat = await kontrakVendorService.create({
                id_vendor: form.id_vendor,
                mekanisme: form.mekanisme,
                nomor_kontrak: form.nomor_kontrak.trim() || null,
                jenis_layanan: form.jenis_layanan.trim() || null,
                rate: form.rate ? Number(form.rate) : null,
                satuan: form.satuan || null,
                ppn_persen: persenAtauNull(form.ppn_persen),
                pph_persen: persenAtauNull(form.pph_persen),
                termin_pembayaran_hari: form.termin_pembayaran_hari ? Number(form.termin_pembayaran_hari) : null,
                jumlah_trip: form.jumlah_trip ? Number(form.jumlah_trip) : null,
                jumlah_hari: form.jumlah_hari ? Number(form.jumlah_hari) : null,
                nilai_kontrak: nilaiKontrakEfektif ? Number(nilaiKontrakEfektif) : null,
                tanggal_mulai: form.tanggal_mulai || null,
                tanggal_selesai: form.tanggal_selesai || null,
                ...(() => {
                    const supirGabungan: { nama: string; telepon: string | null; no_sim: string | null }[] = []
                    const unit = unitRows.map(u => {
                        let supirIndex: number | null = null
                        if (pakaiSupir && u.driver_nama.trim()) {
                            supirGabungan.push({
                                nama: u.driver_nama.trim(),
                                telepon: u.driver_telepon.trim() || null,
                                no_sim: u.driver_no_sim.trim() || null,
                            })
                            supirIndex = supirGabungan.length - 1
                        }
                        return {
                            nopol: u.nopol.trim(),
                            merk: u.merk.trim() || null,
                            jenis: (jenisKendaraanOptions.find(o => o.value === u.id_jenis_kendaraan)?.label ?? u.jenis).trim().slice(0, 100) || null,
                            id_jenis_kendaraan: u.id_jenis_kendaraan || null,
                            tahun: u.tahun ? Number(u.tahun) : null,
                            kapasitas: u.kapasitas.trim() || null,
                            masa_berlaku_stnk: u.masa_berlaku_stnk || null,
                            masa_berlaku_kir: u.masa_berlaku_kir || null,
                            harga_kontrak: Number(u.harga) > 0 ? Number(u.harga) : null,
                            supir_index: supirIndex,
                        }
                    })
                    if (pakaiSupir) {
                        supirRows.forEach(s => supirGabungan.push({
                            nama: s.nama.trim(),
                            telepon: s.telepon.trim() || null,
                            no_sim: s.no_sim.trim() || null,
                        }))
                    }
                    return {
                        ...(unit.length > 0 ? { unit } : {}),
                        ...(pakaiSupir && supirGabungan.length > 0 ? { supir: supirGabungan } : {}),
                    }
                })(),
                ...(salinDari ? { salin_dari_kontrak: salinDari } : {}),
                ...(idPermintaan ? { id_permintaan: idPermintaan } : {}),
                ...(idKontrakInduk ? { id_kontrak_induk: idKontrakInduk } : {}),
                ...(form.id_proyek ? { id_proyek: form.id_proyek } : {}),
            })
            if (dibuat._pesan?.includes('diambil alih')) {
                toast.push(<Notification type="warning" duration={8000} title={dibuat._pesan} />)
            } else {
                toast.push(<Notification type="success" title="Kontrak tersimpan sebagai draft — ajukan approval dari halaman detail" />)
            }
            router.push(ROUTES.KONTRAK_VENDOR_DETAIL(dibuat.id_kontrak_vendor))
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
                    <h3 className="font-bold">Tambah Kontrak Vendor</h3>
                    <p className="text-gray-500 text-sm mt-0.5">Buat kontrak baru dengan vendor</p>
                </div>
            </div>
            {permintaanAsal && (
                <Card className="border border-teal-200 bg-teal-50 dark:border-teal-500/30 dark:bg-teal-500/10">
                    <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                        Dari Permintaan{' '}
                        <a href={ROUTES.PERMINTAAN_VENDOR_DETAIL(permintaanAsal.id_permintaan)} target="_blank" rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 underline hover:text-blue-700">
                            {permintaanAsal.nomor_permintaan}
                        </a>
                        <span className="font-normal text-xs text-teal-600 dark:text-teal-300"> (buka detail permintaan dari Sales di tab baru)</span>
                    </p>
                    <p className="text-sm text-teal-700 dark:text-teal-400 mt-1">
                        {ringkasanJenisDiminta(permintaanAsal)} · {MEKANISME_LABEL[permintaanAsal.mekanisme] ?? permintaanAsal.mekanisme}
                        {permintaanAsal.nama_proyek ? ` · Proyek ${permintaanAsal.nama_proyek}` : ''}
                        — mekanisme & periode sudah terisi otomatis, kontrak akan tertaut ke permintaan ini.
                    </p>
                    {permintaanAsal.harga_penawaran != null && (
                        <p className="text-sm text-teal-700 dark:text-teal-400 mt-1">
                            Harga penawaran dari Sales: <span className="font-semibold">{formatRupiah(permintaanAsal.harga_penawaran)}</span>
                        </p>
                    )}
                    {permintaanAsal.catatan && (
                        <p className="text-xs text-teal-600 dark:text-teal-300 mt-1 whitespace-pre-line">Catatan permintaan: {permintaanAsal.catatan}</p>
                    )}
                </Card>
            )}
            <Card>
                <form onSubmit={e => { e.preventDefault(); handleSubmit() }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                    <FormItem label="Vendor" asterisk invalid={!!errors.id_vendor} errorMessage={errors.id_vendor}>
                        <Select isSearchable placeholder="Pilih vendor..."
                            options={vendorOptions}
                            value={vendorOptions.find(o => o.value === form.id_vendor) ?? null}
                            onChange={opt => setForm(p => ({ ...p, id_vendor: opt?.value ?? '' }))} />
                    </FormItem>
                    <FormItem label="Mekanisme" asterisk>
                        <Select isSearchable={false} options={MEKANISME_OPTIONS}
                            value={MEKANISME_OPTIONS.find(o => o.value === form.mekanisme) ?? null}
                            onChange={opt => {
                                const mekanisme = opt?.value ?? 'unit_only'
                                setForm(p => ({ ...p, mekanisme }))
                                if (mekanisme === 'unit_only') setSupirRows([])
                            }} />
                    </FormItem>
                    <div className="sm:col-span-2">
                        <FormItem label="Proyek (opsional)">
                            <Select isSearchable isClearable placeholder="Pilih proyek..."
                                options={proyekOptions}
                                value={proyekOptions.find(o => o.value === form.id_proyek) ?? null}
                                onChange={opt => setForm(p => ({ ...p, id_proyek: opt?.value ?? '' }))} />
                        </FormItem>
                    </div>
                    <FormItem label="No. Kontrak" invalid={!!errors.nomor_kontrak} errorMessage={errors.nomor_kontrak}>
                        <Input placeholder="Otomatis, mis. 001/PKS/VM/SLI/09/2026" value={form.nomor_kontrak}
                            onChange={e => setForm(p => ({ ...p, nomor_kontrak: e.target.value }))} />
                        <p className="text-xs text-gray-400 mt-1">Kosongkan agar nomor terbit otomatis saat disimpan (format diatur di menu Format Kode). Isi manual hanya untuk kontrak lama.</p>
                    </FormItem>
                    <FormItem label="Nilai Kontrak" asterisk invalid={!!errors.nilai_kontrak} errorMessage={errors.nilai_kontrak}>
                        <Input prefix="Rp" placeholder="0" disabled={nilaiDariUnit}
                            value={nilaiKontrakEfektif ? formatNum(Number(nilaiKontrakEfektif)) : ''}
                            onChange={e => setForm(p => ({ ...p, nilai_kontrak: e.target.value.replace(/\D/g, '') }))} />
                        {nilaiDariUnit && (
                            <p className="text-xs text-gray-400 mt-1">Dihitung otomatis dari jumlah harga {formatNum(unitRows.length)} unit di bawah</p>
                        )}
                        {!nilaiDariUnit && jumlahUnitBerharga > 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">Lengkapi harga semua unit agar nilai kontrak terhitung otomatis</p>
                        )}
                        {!nilaiDariUnit && jumlahUnitBerharga === 0 && (
                            <p className="text-xs text-gray-400 mt-1">Bisa dihitung otomatis — isi kolom Harga tiap unit di bawah</p>
                        )}
                    </FormItem>
                    <FormItem label="Rate" asterisk={rateWajib} invalid={!!errors.rate} errorMessage={errors.rate}>
                        <Input prefix="Rp" placeholder="0"
                            value={form.rate ? formatNum(Number(form.rate)) : ''}
                            onChange={e => setForm(p => ({ ...p, rate: e.target.value.replace(/\D/g, '') }))} />
                        {estimasiRate && <p className="text-xs text-gray-400 mt-1">{estimasiRate}</p>}
                        {!estimasiRate && !rateWajib && <p className="text-xs text-gray-400 mt-1">Opsional — wajib hanya untuk satuan Per Trip</p>}
                    </FormItem>
                    <FormItem label="Satuan Kontrak" asterisk invalid={!!errors.satuan} errorMessage={errors.satuan}>
                        <Select isSearchable={false} isClearable placeholder="Pilih satuan..."
                            options={SATUAN_OPTIONS}
                            value={SATUAN_OPTIONS.find(o => o.value === form.satuan) ?? null}
                            onChange={opt => {
                                setForm(p => ({ ...p, satuan: opt?.value ?? '' }))
                                setErrors(p => ({ ...p, rate: '' }))
                            }} />
                    </FormItem>
                    <FormItem label="Tanggal Mulai" asterisk invalid={!!errors.tanggal_mulai} errorMessage={errors.tanggal_mulai}>
                        <DatePicker inputFormat="DD/MM/YYYY"
                            value={form.tanggal_mulai ? dayjs(form.tanggal_mulai).toDate() : null}
                            onChange={date => setForm(p => ({ ...p, tanggal_mulai: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                    </FormItem>
                    <FormItem label="Tanggal Selesai" asterisk invalid={!!errors.tanggal_selesai} errorMessage={errors.tanggal_selesai}>
                        <DatePicker inputFormat="DD/MM/YYYY"
                            value={form.tanggal_selesai ? dayjs(form.tanggal_selesai).toDate() : null}
                            onChange={date => setForm(p => ({ ...p, tanggal_selesai: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                    </FormItem>
                    <PajakKontrakFields
                        nilaiKontrak={Number(nilaiKontrakEfektif) || 0}
                        ppn={form.ppn_persen}
                        pph={form.pph_persen}
                        onPpnChange={v => setForm(p => ({ ...p, ppn_persen: v }))}
                        onPphChange={v => setForm(p => ({ ...p, pph_persen: v }))} />
                    <FormItem label="Termin Pembayaran">
                        <Input suffix="hari" placeholder="0"
                            value={form.termin_pembayaran_hari}
                            onChange={e => setForm(p => ({ ...p, termin_pembayaran_hari: e.target.value.replace(/\D/g, '') }))} />
                    </FormItem>
                    <FormItem label="Jumlah Trip">
                        <Input suffix="trip" placeholder="0"
                            value={form.jumlah_trip}
                            onChange={e => setForm(p => ({ ...p, jumlah_trip: e.target.value.replace(/\D/g, '') }))} />
                    </FormItem>
                    <FormItem label="Jumlah Hari">
                        <Input suffix="hari" placeholder="0"
                            value={form.jumlah_hari}
                            onChange={e => setForm(p => ({ ...p, jumlah_hari: e.target.value.replace(/\D/g, '') }))} />
                    </FormItem>
                </div>

                {false && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <FormItem label="Salin dari Kontrak Sebelumnya">
                        <p className="text-xs text-gray-400 -mt-1 mb-2">Unit & supir kontrak lama vendor ini yang belum berpindah akan ditautkan ke kontrak baru</p>
                        <Select isSearchable isClearable
                            isDisabled={!form.id_vendor || kontrakLamaOptions.length === 0}
                            placeholder={!form.id_vendor
                                ? 'Pilih vendor dahulu...'
                                : kontrakLamaOptions.length === 0
                                    ? 'Vendor ini belum punya kontrak lain'
                                    : 'Pilih kontrak lama...'}
                            options={kontrakLamaOptions}
                            value={kontrakLamaOptions.find(o => o.value === salinDari) ?? null}
                            onChange={opt => setSalinDari(opt?.value ?? '')} />
                    </FormItem>
                </div>
                )}

                {form.id_vendor && (
                    <div className="mt-2 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <FormItem label="Kontrak Payung (opsional)">
                            <p className="text-xs text-gray-400 -mt-1 mb-2">Tautkan kontrak ini sebagai turunan dari kontrak payung vendor yang sama — plafon nilai payung bersifat monitoring, tidak memblokir</p>
                            <Select isSearchable isClearable
                                isDisabled={kontrakPayungOptions.length === 0}
                                placeholder={kontrakPayungOptions.length === 0
                                    ? 'Vendor ini belum punya kontrak yang bisa jadi payung'
                                    : 'Pilih kontrak payung...'}
                                options={kontrakPayungOptions}
                                value={kontrakPayungOptions.find(o => o.value === idKontrakInduk) ?? null}
                                onChange={opt => setIdKontrakInduk(opt?.value ?? '')} />
                        </FormItem>
                    </div>
                )}

                <div className="mt-2 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                            <p className="text-sm font-semibold">{pakaiSupir ? 'Pasangan Unit + Driver' : 'Unit Disewa'}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{pakaiSupir ? 'Satu baris = satu paket: unit beserta driver bawaannya dari vendor' : 'Unit milik vendor yang langsung terikat ke kontrak ini'}</p>
                            {memuatUnitLama && <p className="text-xs text-gray-400 mt-1">Memuat unit vendor ini...</p>}
                            {!memuatUnitLama && unitRows.some(r => r.unit_lama) && (
                                <p className="text-xs text-teal-600 dark:text-teal-400 mt-1">
                                    {formatNum(unitRows.filter(r => r.unit_lama).length)} unit yang sudah terdaftar di vendor ini dimuat otomatis. Hapus baris yang tidak ikut kontrak baru.
                                </p>
                            )}
                            {!memuatUnitLama && unitRows.some(r => r.unit_lama?.disalin) && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {formatNum(unitRows.filter(r => r.unit_lama?.disalin).length)} di antaranya masih terikat kontrak berjalan — datanya disalin ke kontrak ini, kontrak lamanya tetap memegang unit tersebut.
                                </p>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Tooltip title="Unduh Template">
                                <Button type="button" size="sm" variant="default" icon={<HiOutlineDownload />}
                                    loading={downloadingTemplate === 'unit'}
                                    onClick={() => unduhTemplate('unit')} />
                            </Tooltip>
                            <Upload accept=".xlsx" showList={false} uploadLimit={1} onChange={uploadExcelUnit}>
                                <Tooltip title="Upload Excel (Timpa)">
                                    <Button type="button" size="sm" variant="default" icon={<HiOutlineUpload />}
                                        loading={parsing === 'unit'} />
                                </Tooltip>
                            </Upload>
                            {unitRows.length > 0 && (
                                <Tooltip title="Hapus Semua">
                                    <Button type="button" size="sm" variant="default" icon={<HiOutlineTrash />}
                                        className="text-red-500 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/10"
                                        onClick={() => setHapusSemuaTarget('unit')} />
                                </Tooltip>
                            )}
                            <Tooltip title={pakaiSupir ? 'Tambah Pasangan' : 'Tambah Unit'}>
                                <Button type="button" size="sm" variant="solid" icon={<HiPlusCircle />}
                                    onClick={() => setUnitRows(prev => [...prev, emptyUnitRow()])} />
                            </Tooltip>
                        </div>
                    </div>
                    {unitRows.length === 0 ? (
                        <p className="text-sm text-gray-400">{pakaiSupir ? 'Belum ada pasangan unit + driver ditambahkan.' : 'Belum ada unit ditambahkan.'}</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                                        <th className="py-2 pr-2 w-8">No</th>
                                        <th className="py-2 pr-2">Nopol <span className="text-red-500">*</span></th>
                                        <th className="py-2 pr-2">Merk</th>
                                        <th className="py-2 pr-2">Jenis Kendaraan</th>
                                        {!pakaiSupir && <th className="py-2 pr-2">Tahun</th>}
                                        {!pakaiSupir && <th className="py-2 pr-2">Kapasitas / Muatan / Kubikasi</th>}
                                        {pakaiSupir && <th className="py-2 pr-2">Nama Driver</th>}
                                        {pakaiSupir && <th className="py-2 pr-2">Telepon Driver</th>}
                                        {pakaiSupir && <th className="py-2 pr-2">No. SIM</th>}
                                        <th className="py-2 pr-2">Habis Masa Berlaku STNK <span className="text-red-500">*</span></th>
                                        <th className="py-2 pr-2">Habis Masa Berlaku KIR <span className="text-red-500">*</span></th>
                                        <th className="py-2 pr-2">Harga</th>
                                        <th className="py-2 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {unitRows.map((u, i) => (
                                        <tr key={i} className="border-t border-gray-100 dark:border-gray-700 align-top">
                                            <td className="py-2 pr-2 pt-4 text-gray-400">{i + 1}</td>
                                            <td className="py-2 pr-2 min-w-36">
                                                <Input size="sm" placeholder="B 1234 XYZ" value={u.nopol} invalid={!!errors[`unit_${i}_nopol`]}
                                                    disabled={!!u.unit_lama}
                                                    onChange={e => ubahUnitRow(i, { nopol: e.target.value })} />
                                                {errors[`unit_${i}_nopol`] && <p className="text-red-500 text-xs mt-1">{errors[`unit_${i}_nopol`]}</p>}
                                                {u.unit_lama && (
                                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                                        {u.unit_lama.disalin ? (
                                                            <span className="text-[11px] text-indigo-600 dark:text-indigo-400">Disalin dari {u.unit_lama.nomor_kontrak_terikat || 'kontrak berjalan'}</span>
                                                        ) : (
                                                            <span className="text-[11px] text-teal-600 dark:text-teal-400">Unit lama{u.unit_lama.nomor_kontrak_terikat ? ` · ${u.unit_lama.nomor_kontrak_terikat}` : ''}</span>
                                                        )}
                                                        <StatusOperasionalUnitTag status={u.unit_lama.status_operasional} />
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2 pr-2 min-w-32">
                                                <Input size="sm" placeholder="Hino Dutro" value={u.merk}
                                                    onChange={e => ubahUnitRow(i, { merk: e.target.value })} />
                                            </td>
                                            <td className="py-2 pr-2 min-w-44">
                                                <Select size="sm" isSearchable isClearable placeholder="Pilih..."
                                                    options={jenisKendaraanOptions}
                                                    value={jenisKendaraanOptions.find(o => o.value === u.id_jenis_kendaraan) ?? null}
                                                    menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                                                    styles={{ menuPortal: base => ({ ...base, zIndex: 60 }) }}
                                                    onChange={opt => ubahUnitRow(i, { id_jenis_kendaraan: (opt as { value: string } | null)?.value ?? '' })} />
                                            </td>
                                            {!pakaiSupir && (
                                                <td className="py-2 pr-2 w-24 min-w-20">
                                                    <Input size="sm" placeholder="2024" value={u.tahun}
                                                        onChange={e => ubahUnitRow(i, { tahun: e.target.value.replace(/\D/g, '') })} />
                                                </td>
                                            )}
                                            {!pakaiSupir && (
                                                <td className="py-2 pr-2 min-w-28">
                                                    <Input size="sm" placeholder="20 ton" value={u.kapasitas}
                                                        onChange={e => ubahUnitRow(i, { kapasitas: e.target.value })} />
                                                </td>
                                            )}
                                            {pakaiSupir && (
                                                <td className="py-2 pr-2 min-w-44">
                                                    <Input size="sm" placeholder={u.unit_lama?.nama_supir_default ? `Tetap: ${u.unit_lama.nama_supir_default}` : 'Nama driver bawaan'} value={u.driver_nama}
                                                        onChange={e => ubahUnitRow(i, { driver_nama: e.target.value })} />
                                                    {u.unit_lama?.nama_supir_default && !u.driver_nama.trim() && (
                                                        <p className="text-[11px] text-gray-400 mt-1">Kosongkan untuk tetap pakai driver {u.unit_lama.nama_supir_default}</p>
                                                    )}
                                                </td>
                                            )}
                                            {pakaiSupir && (
                                                <td className="py-2 pr-2 min-w-36">
                                                    <Input size="sm" placeholder="08xxxxxxxxxx" value={u.driver_telepon}
                                                        onChange={e => ubahUnitRow(i, { driver_telepon: e.target.value })} />
                                                </td>
                                            )}
                                            {pakaiSupir && (
                                                <td className="py-2 pr-2 min-w-36">
                                                    <Input size="sm" placeholder="Nomor SIM" value={u.driver_no_sim}
                                                        onChange={e => ubahUnitRow(i, { driver_no_sim: e.target.value })} />
                                                </td>
                                            )}
                                            <td className="py-2 pr-2 min-w-36">
                                                <DatePicker size="sm" inputFormat="DD/MM/YYYY"
                                                    value={u.masa_berlaku_stnk ? dayjs(u.masa_berlaku_stnk).toDate() : null}
                                                    onChange={date => ubahUnitRow(i, { masa_berlaku_stnk: date ? dayjs(date).format('YYYY-MM-DD') : '' })} />
                                                {errors[`unit_${i}_stnk`] && <p className="text-red-500 text-xs mt-1">{errors[`unit_${i}_stnk`]}</p>}
                                            </td>
                                            <td className="py-2 pr-2 min-w-36">
                                                <DatePicker size="sm" inputFormat="DD/MM/YYYY"
                                                    value={u.masa_berlaku_kir ? dayjs(u.masa_berlaku_kir).toDate() : null}
                                                    onChange={date => ubahUnitRow(i, { masa_berlaku_kir: date ? dayjs(date).format('YYYY-MM-DD') : '' })} />
                                                {errors[`unit_${i}_kir`] && <p className="text-red-500 text-xs mt-1">{errors[`unit_${i}_kir`]}</p>}
                                            </td>
                                            <td className="py-2 pr-2 min-w-40">
                                                <Input size="sm" prefix="Rp" placeholder="0" invalid={!!errors[`unit_${i}_harga`]}
                                                    value={u.harga ? formatNum(Number(u.harga)) : ''}
                                                    onChange={e => ubahUnitRow(i, { harga: e.target.value.replace(/\D/g, '').slice(0, 12) })} />
                                                {errors[`unit_${i}_harga`] && <p className="text-red-500 text-xs mt-1">{errors[`unit_${i}_harga`]}</p>}
                                            </td>
                                            <td className="py-2 pt-3">
                                                <button type="button"
                                                    onClick={() => setUnitRows(prev => prev.filter((_, idx) => idx !== i))}
                                                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-400 transition-colors">
                                                    <HiOutlineTrash />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {jumlahUnitBerharga > 0 && (
                                <p className="text-sm text-right mt-3">
                                    <span className="text-gray-500">Total harga unit: </span>
                                    <span className="font-semibold">{formatRupiah(totalHargaUnit)}</span>
                                    {nilaiDariUnit && <span className="text-xs text-gray-400"> — menjadi nilai kontrak</span>}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {TAMPILKAN_SUPIR_CADANGAN && pakaiSupir && (
                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <p className="text-sm font-semibold">Supir Cadangan (Opsional)</p>
                                <p className="text-xs text-gray-400 mt-0.5">Driver vendor tanpa unit bawaan — pengganti/rotasi; driver utama diisi langsung di baris pasangan di atas</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Tooltip title="Unduh Template">
                                    <Button type="button" size="sm" variant="default" icon={<HiOutlineDownload />}
                                        loading={downloadingTemplate === 'supir'}
                                        onClick={() => unduhTemplate('supir')} />
                                </Tooltip>
                                <Upload accept=".xlsx" showList={false} uploadLimit={1} onChange={uploadExcelSupir}>
                                    <Tooltip title="Upload Excel (Timpa)">
                                        <Button type="button" size="sm" variant="default" icon={<HiOutlineUpload />}
                                            loading={parsing === 'supir'} />
                                    </Tooltip>
                                </Upload>
                                {supirRows.length > 0 && (
                                    <Tooltip title="Hapus Semua">
                                        <Button type="button" size="sm" variant="default" icon={<HiOutlineTrash />}
                                            className="text-red-500 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/10"
                                            onClick={() => setHapusSemuaTarget('supir')} />
                                    </Tooltip>
                                )}
                                <Tooltip title="Tambah Supir">
                                    <Button type="button" size="sm" variant="solid" icon={<HiPlusCircle />}
                                        onClick={() => setSupirRows(prev => [...prev, emptySupirRow()])} />
                                </Tooltip>
                            </div>
                        </div>
                        {supirRows.length === 0 ? (
                            <p className="text-sm text-gray-400">Tidak ada supir cadangan — kosongkan bila semua driver sudah dipasangkan di atas.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                                            <th className="py-2 pr-2 w-8">No</th>
                                            <th className="py-2 pr-2">Nama <span className="text-red-500">*</span></th>
                                            <th className="py-2 pr-2">Telepon</th>
                                            <th className="py-2 pr-2">No. SIM</th>
                                            <th className="py-2 w-10"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {supirRows.map((s, i) => (
                                            <tr key={i} className="border-t border-gray-100 dark:border-gray-700 align-top">
                                                <td className="py-2 pr-2 pt-4 text-gray-400">{i + 1}</td>
                                                <td className="py-2 pr-2 min-w-44">
                                                    <Input size="sm" placeholder="Nama supir" value={s.nama} invalid={!!errors[`supir_${i}_nama`]}
                                                        onChange={e => ubahSupirRow(i, { nama: e.target.value })} />
                                                    {errors[`supir_${i}_nama`] && <p className="text-red-500 text-xs mt-1">{errors[`supir_${i}_nama`]}</p>}
                                                </td>
                                                <td className="py-2 pr-2 min-w-36">
                                                    <Input size="sm" placeholder="08xxxxxxxxxx" value={s.telepon}
                                                        onChange={e => ubahSupirRow(i, { telepon: e.target.value })} />
                                                </td>
                                                <td className="py-2 pr-2 min-w-36">
                                                    <Input size="sm" placeholder="Nomor SIM" value={s.no_sim}
                                                        onChange={e => ubahSupirRow(i, { no_sim: e.target.value })} />
                                                </td>
                                                <td className="py-2 pt-3">
                                                    <button type="button"
                                                        onClick={() => setSupirRows(prev => prev.filter((_, idx) => idx !== i))}
                                                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-400 transition-colors">
                                                        <HiOutlineTrash />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <Button type="button" variant="plain" onClick={() => router.back()}>Kembali</Button>
                    <Button type="submit" variant="solid" loading={loading}>Simpan</Button>
                </div>
                </form>
            </Card>

            <Dialog isOpen={!!parseGagal} width={520}
                onRequestClose={() => setParseGagal(null)} onClose={() => setParseGagal(null)}>
                <h5 className="text-base font-semibold mb-4">Baris Gagal — {parseGagal?.judul}</h5>
                <div className="max-h-80 overflow-y-auto flex flex-col gap-2">
                    {parseGagal?.daftar.map((g, idx) => (
                        <p key={idx} className="text-sm text-gray-600 dark:text-gray-300">
                            <span className="font-semibold">Baris {g.baris}:</span>{' '}
                            <span className="text-red-500">{g.alasan}</span>
                        </p>
                    ))}
                </div>
                <div className="flex justify-end mt-6">
                    <Button variant="solid" onClick={() => setParseGagal(null)}>Tutup</Button>
                </div>
            </Dialog>

            <ConfirmDialog isOpen={!!hapusSemuaTarget} type="danger" title="Hapus Semua"
                onClose={() => setHapusSemuaTarget(null)} onConfirm={handleHapusSemua}>
                <p>
                    Hapus semua {hapusSemuaTarget === 'supir' ? 'supir cadangan' : (pakaiSupir ? 'pasangan unit + driver' : 'unit')} yang sudah ditambahkan di tabel ini?
                </p>
            </ConfirmDialog>
        </div>
    )
}
