'use client'
import { usePratinjauBerkas } from '@/components/shared/PratinjauBerkasProvider'
import { Fragment, use, useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, Button, Dialog, FormItem, Input, Tag, Tooltip, toast, Notification } from '@/components/ui'
import Select from '@/components/ui/Select'
import DatePicker from '@/components/ui/DatePicker'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import LogApprovalDialog from '@/components/shared/LogApprovalDialog'
import AjukanApprovalDialog from '@/components/shared/AjukanApprovalDialog'
import PanelAlurStatus, { KELAS_IKON_LOG_APPROVAL, KELAS_TOMBOL_BATAL } from '@/components/shared/PanelAlurStatus'
import TeksLipat from '@/components/shared/TeksLipat'
import dayjs from 'dayjs'
import { HiArrowLeft, HiOutlinePencilAlt, HiOutlineTrash, HiPlusCircle, HiOutlineDownload, HiOutlineClipboardList, HiOutlinePaperAirplane, HiOutlineBadgeCheck, HiOutlineBan } from 'react-icons/hi'
import { PiFilePdfDuotone } from 'react-icons/pi'
import axios from 'axios'
import { parseApiError } from '@/utils/error.util'
import { konsolidasiVendorService, KonsolidasiRekap } from '@/services/konsolidasiVendor.service'
import { formatRupiah, formatNum } from '@/utils/formatNumber'
import BiayaTambahanInput, { BarisBiaya, biayaBelumLengkap, kePayloadBiaya, totalBiaya } from '../BiayaTambahanInput'
import { ROUTES } from '@/constants/route.constant'
import { API_ENDPOINTS } from '@/constants/api.constant'
import { invoiceVendorService, InvoiceVendor, PembayaranVendor, RingkasanKontrakVendor } from '@/services/invoice-vendor.service'
import { arusKasService, PengajuanKeuanganInfo } from '@/services/arusKas.service'
import LogAktivitasKeuanganDialog from '@/components/shared/LogAktivitasKeuanganDialog'
import { STATUS_LABEL as STATUS_PENGAJUAN_LABEL, STATUS_TAG as STATUS_PENGAJUAN_TAG } from '../../arus-kas/pengajuanMeta'
import { KontrakVendor } from '@/services/vendor.service'
import { tipePembayaranService, TipePembayaran } from '@/services/tipe-pembayaran.service'
import { STATUS_TAG, STATUS_LABEL, BAYAR_TAG, BAYAR_LABEL } from '../DaftarInvoiceTab'

const TAHAP_INVOICE_VENDOR = [
    { status: 'draft',             label: 'Draft' },
    { status: 'menunggu_approval', label: 'Approval' },
    { status: 'diverifikasi',      label: 'Diverifikasi' },
    { status: 'lunas',             label: 'Lunas' },
]

const LANGKAH_INVOICE_VENDOR: Record<string, { judul: string; keterangan: string }> = {
    draft:                 { judul: 'Siap diverifikasi?',                    keterangan: 'Invoice perlu disetujui approver dulu sebelum bisa dibayar.' },
    draft_tanpa_approval:  { judul: 'Siap diverifikasi?',                    keterangan: 'Approval sedang nonaktif — invoice bisa langsung diverifikasi.' },
    menunggu_approval:     { judul: 'Menunggu keputusan approver',           keterangan: 'Invoice belum bisa dibayar sampai ada keputusan.' },
    ditolak:               { judul: 'Perbaiki lalu ajukan ulang',            keterangan: 'Edit invoice ini — setelah disimpan, status kembali ke Draft dan bisa diajukan approval lagi.' },
    diverifikasi_belum:    { judul: 'Invoice terverifikasi — siap dibayar',  keterangan: 'Pembayaran tiap termin diajukan lewat Keuangan → Proses Pembayaran; status pembayaran diperbarui otomatis saat ditransfer.' },
    diverifikasi_sebagian: { judul: 'Pembayaran sedang berjalan',            keterangan: 'Sebagian termin sudah dibayar — sisanya masih menunggu transfer.' },
    diverifikasi_lunas:    { judul: 'Invoice lunas',                         keterangan: 'Seluruh termin sudah dibayar — tidak ada aksi lanjutan.' },
}

const MEKANISME_LABEL: Record<string, string> = {
    unit_only: 'Unit Only', unit_driver: 'Unit + Driver', full: 'All In',
}

const TRIP_STATUS_CLASS: Record<string, string> = {
    belum_mulai: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
    berjalan:    'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    selesai:     'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    dibatalkan:  'bg-red-100 text-red-500 dark:bg-red-900/30 dark:text-red-400',
}

const TRIP_STATUS_LABEL: Record<string, string> = {
    belum_mulai: 'Belum Mulai', berjalan: 'Berjalan', selesai: 'Selesai', dibatalkan: 'Dibatalkan',
}

const METODE_LABEL: Record<string, string> = {
    transfer: 'Transfer', tunai: 'Tunai', giro: 'Giro',
}

const BAYAR_FORM_KOSONG = {
    tanggal_bayar: dayjs().format('YYYY-MM-DD'),
    nominal: '', metode: '', bank_pengirim: '', no_referensi: '', catatan: '',
}

export default function InvoiceVendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { klik } = usePratinjauBerkas()
    const { id } = use(params)
    const router = useRouter()
    const [data, setData]       = useState<InvoiceVendor | null>(null)
    const [loading, setLoading] = useState(true)

    const [editing, setEditing] = useState(false)
    const [form, setForm]       = useState({
        id_kontrak_vendor: '', nomor_invoice: '', tanggal_invoice: '', jatuh_tempo: '',
        no_po: '', no_kontrak: '', nopol: '', tipe_kendaraan: '',
        tipe_pembayaran: '', top_hari: '', periode_dari: '', periode_sampai: '',
        dpp: '', ppn: '', pph: '', keterangan: '',
    })
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [biaya, setBiaya] = useState<BarisBiaya[]>([])
    const [saving, setSaving]         = useState(false)
    const [ppnPersen, setPpnPersen] = useState('')
    const [pphPersen, setPphPersen] = useState('')
    const nominalDariPersen = (dpp: string, persen: string) => {
        const nilai = Number(persen)
        if (!dpp || !persen || Number.isNaN(nilai)) return ''
        return String(Math.round((Number(dpp) || 0) * nilai / 100))
    }
    const persenDariNominal = (dpp: number, nominal: number) =>
        dpp > 0 && nominal > 0 ? String(Math.round(nominal / dpp * 10000) / 100) : ''
    const [kontrakList, setKontrakList] = useState<KontrakVendor[]>([])
    const [tipePembayaranList, setTipePembayaranList] = useState<TipePembayaran[]>([])

    const [rekapKonsolidasi, setRekapKonsolidasi] = useState<KonsolidasiRekap | null>(null)


    const [downloadingPdf, setDownloadingPdf] = useState(false)
    const [downloadingTermin, setDownloadingTermin] = useState<string | null>(null)
    const [logOpen, setLogOpen] = useState(false)

    const [showBayar, setShowBayar]     = useState(false)
    const [bayarForm, setBayarForm]     = useState({ ...BAYAR_FORM_KOSONG })
    const [bayarErrors, setBayarErrors] = useState<Record<string, string>>({})
    const [savingBayar, setSavingBayar] = useState(false)
    const [deleteBayarTarget, setDeleteBayarTarget] = useState<PembayaranVendor | null>(null)
    const [deletingBayar, setDeletingBayar]         = useState(false)

    const [logPengajuanOpen, setLogPengajuanOpen] = useState(false)
    const [logPengajuanInfo, setLogPengajuanInfo] = useState<PengajuanKeuanganInfo | null>(null)
    const [logPengajuanLoading, setLogPengajuanLoading] = useState(false)

    const bukaLogPengajuan = (idPengajuan: string) => {
        setLogPengajuanOpen(true)
        setLogPengajuanInfo(null)
        setLogPengajuanLoading(true)
        arusKasService.riwayatPengajuan(idPengajuan)
            .then(setLogPengajuanInfo)
            .catch(err => toast.push(<Notification type="danger" title={parseApiError(err)} />))
            .finally(() => setLogPengajuanLoading(false))
    }

    const toFormState = (d: InvoiceVendor) => ({
        id_kontrak_vendor: d.id_kontrak_vendor ?? '',
        nomor_invoice:     d.nomor_invoice,
        tanggal_invoice:   d.tanggal_invoice,
        jatuh_tempo:       d.jatuh_tempo ?? '',
        no_po:             d.no_po ?? '',
        no_kontrak:        d.no_kontrak ?? '',
        nopol:             d.nopol ?? '',
        tipe_kendaraan:    d.tipe_kendaraan ?? '',
        tipe_pembayaran:   d.tipe_pembayaran ?? '',
        top_hari:          d.top_hari ? String(d.top_hari) : '',
        periode_dari:      d.periode_dari ?? '',
        periode_sampai:    d.periode_sampai ?? '',
        dpp:               String(d.dpp ?? ''),
        ppn:               d.ppn ? String(d.ppn) : '',
        pph:               d.pph ? String(d.pph) : '',
        keterangan:        d.keterangan ?? '',
    })

    const fetchDetail = useCallback(async () => {
        try {
            const d = await invoiceVendorService.get(id)
            setData(d)
            setForm(toFormState(d))
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => { fetchDetail() }, [fetchDetail])

    useEffect(() => {
        tipePembayaranService.list(1, 999)
            .then(res => setTipePembayaranList(res.data))
            .catch(() => setTipePembayaranList([]))
    }, [])

    useEffect(() => {
        if (!data?.id_vendor || !data.periode_dari || !data.periode_sampai) {
            setRekapKonsolidasi(null)
            return
        }
        konsolidasiVendorService.rekap(data.id_vendor, data.periode_dari, data.periode_sampai)
            .then(setRekapKonsolidasi)
            .catch(() => setRekapKonsolidasi(null))
    }, [data?.id_vendor, data?.periode_dari, data?.periode_sampai])

    useEffect(() => {
        if (!editing || !data?.id_vendor) return
        axios.get(API_ENDPOINTS.KONTRAK_VENDOR, { params: { id_vendor: data.id_vendor, limit: 999 } })
            .then(r => setKontrakList(r.data.data as KontrakVendor[]))
            .catch(() => setKontrakList([]))
    }, [editing, data?.id_vendor])

    const poKontrakTerpilih = kontrakList.find(k => k.id_kontrak_vendor === form.id_kontrak_vendor)?.nomor_po ?? null
    const kontrakOptions = kontrakList.map(k => ({
        value: k.id_kontrak_vendor,
        label: `${k.nomor_kontrak ?? 'Tanpa nomor'} · ${MEKANISME_LABEL[k.mekanisme] ?? k.mekanisme}`,
    }))

    const [ringkasanKontrakEdit, setRingkasanKontrakEdit] = useState<RingkasanKontrakVendor | null>(null)
    useEffect(() => {
        setRingkasanKontrakEdit(null)
        if (!editing || !form.id_kontrak_vendor) return
        let batal = false
        invoiceVendorService.ringkasanKontrak(form.id_kontrak_vendor, id)
            .then(r => { if (!batal) setRingkasanKontrakEdit(r) })
            .catch(() => {})
        return () => { batal = true }
    }, [editing, form.id_kontrak_vendor, id])
    const sisaKontrakEdit = ringkasanKontrakEdit?.sisa ?? null
    const dppNaikAtauKontrakGanti = form.id_kontrak_vendor !== (data?.id_kontrak_vendor ?? '')
        || (Number(form.dpp) || 0) > (data?.dpp ?? 0)
    const pesanMelebihiKontrakEdit = sisaKontrakEdit !== null && dppNaikAtauKontrakGanti && (Number(form.dpp) || 0) > sisaKontrakEdit
        ? `DPP melebihi sisa nilai kontrak (${formatRupiah(sisaKontrakEdit)})`
        : ''

    const tipePembayaranOptions = tipePembayaranList
        .filter(t => t.aktif)
        .map(t => ({ value: t.kode_tipe, label: t.nama_tipe }))
    const tipePembayaranLabelMap = Object.fromEntries(tipePembayaranList.map(t => [t.kode_tipe, t.nama_tipe]))

    useEffect(() => {
        if (!editing) return
        setForm(p => ({ ...p, ppn: nominalDariPersen(p.dpp, ppnPersen) }))
    }, [editing, form.dpp, ppnPersen])

    useEffect(() => {
        if (!editing) return
        setForm(p => ({ ...p, pph: nominalDariPersen(p.dpp, pphPersen) }))
    }, [editing, form.dpp, pphPersen])

    const totalEdit = Math.max((Number(form.dpp) || 0) + (Number(form.ppn) || 0) - (Number(form.pph) || 0), 0) + totalBiaya(biaya)

    const validateEdit = () => {
        const e: Record<string, string> = {}
        if (!form.nomor_invoice.trim()) e.nomor_invoice = 'Nomor invoice wajib diisi'
        if (!form.tanggal_invoice) e.tanggal_invoice = 'Tanggal invoice wajib diisi'
        if (biayaBelumLengkap(biaya)) e.biaya_tambahan = 'Lengkapi nama dan nominal setiap biaya tambahan'
        if (!form.dpp) e.dpp = 'DPP wajib diisi'
        else if (pesanMelebihiKontrakEdit) e.dpp = pesanMelebihiKontrakEdit
        setFormErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSave = async () => {
        if (!validateEdit()) {
            toast.push(<Notification type="danger" title="Periksa kembali data yang belum lengkap" />)
            return
        }
        setSaving(true)
        try {
            const updated = await invoiceVendorService.update(id, {
                id_kontrak_vendor: form.id_kontrak_vendor || null,
                nomor_invoice: form.nomor_invoice.trim(),
                tanggal_invoice: form.tanggal_invoice,
                jatuh_tempo: form.jatuh_tempo || null,
                no_po: form.no_po.trim() || null,
                no_kontrak: form.no_kontrak.trim() || null,
                nopol: form.nopol.trim() || null,
                tipe_kendaraan: form.tipe_kendaraan.trim() || null,
                tipe_pembayaran: form.tipe_pembayaran || null,
                top_hari: form.tipe_pembayaran === 'top' && form.top_hari ? Number(form.top_hari) : null,
                periode_dari: form.periode_dari || null,
                periode_sampai: form.periode_sampai || null,
                dpp: Number(form.dpp),
                ppn: form.ppn ? Number(form.ppn) : 0,
                pph: form.pph ? Number(form.pph) : 0,
                biaya_tambahan: kePayloadBiaya(biaya),
                keterangan: form.keterangan.trim() || null,
            })
            setData(updated)
            setForm(toFormState(updated))
            setEditing(false)
            setFormErrors({})
            toast.push(<Notification type="success" title="Invoice berhasil diperbarui" />)
            fetchDetail()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setSaving(false)
        }
    }

    const [ajukanOpen, setAjukanOpen] = useState(false)
    const [verifikasiLangsungOpen, setVerifikasiLangsungOpen] = useState(false)
    const [memverifikasi, setMemverifikasi] = useState(false)
    const [batalOpen, setBatalOpen] = useState(false)
    const [alasanBatal, setAlasanBatal] = useState('')
    const [membatalkan, setMembatalkan] = useState(false)

    const handleExportPdf = async () => {
        setDownloadingPdf(true)
        try {
            const res = await axios.get(API_ENDPOINTS.INVOICE_VENDOR_EXPORT_PDF(id), { responseType: 'blob' })
            const href = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = href
            link.download = `invoice-vendor-${data?.nomor_invoice ?? id}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(href)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setDownloadingPdf(false)
        }
    }

    const handleExportTermin = async (idPembayaran: string) => {
        setDownloadingTermin(idPembayaran)
        try {
            const res = await axios.get(API_ENDPOINTS.INVOICE_VENDOR_PEMBAYARAN_EXPORT_PDF(id, idPembayaran), { responseType: 'blob' })
            const href = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = href
            link.download = `kwitansi-${data?.nomor_invoice ?? id}-${idPembayaran}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(href)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setDownloadingTermin(null)
        }
    }

    const sisa         = data?.sisa ?? 0
    const totalDibayar = data?.total_dibayar ?? 0
    const pembayaran   = data?.pembayaran ?? []
    const pengajuanPembayaran = data?.pengajuan_pembayaran ?? []
    const pengajuanBerjalan = pengajuanPembayaran.filter(p => p.status !== 'ditransfer')
    const idPengajuanByNomor: Record<string, string> = Object.fromEntries(
        pengajuanPembayaran.map(p => [p.nomor_pengajuan, p.id_pengajuan])
    )

    const handleSimpanBayar = async () => {
        const e: Record<string, string> = {}
        if (!bayarForm.nominal || Number(bayarForm.nominal) <= 0) e.nominal = 'Nominal wajib diisi'
        else if (Number(bayarForm.nominal) > sisa) e.nominal = 'Nominal melebihi sisa tagihan'
        setBayarErrors(e)
        if (Object.keys(e).length > 0) return

        setSavingBayar(true)
        try {
            const hasil = await invoiceVendorService.ajukanPembayaran(id, {
                nominal: Number(bayarForm.nominal),
                catatan: bayarForm.catatan.trim() || null,
            })
            toast.push(<Notification type="success"
                title={`Pengajuan ${hasil.nomor_pengajuan} dibuat — pantau di menu Proses Pembayaran`} />)
            setShowBayar(false)
            setBayarForm({ ...BAYAR_FORM_KOSONG })
            setBayarErrors({})
            fetchDetail()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setSavingBayar(false)
        }
    }

    const handleDeleteBayar = async () => {
        if (!deleteBayarTarget) return
        setDeletingBayar(true)
        try {
            await invoiceVendorService.deletePembayaran(id, deleteBayarTarget.id_pembayaran_vendor)
            toast.push(<Notification type="success" title="Pembayaran berhasil dihapus" />)
            setDeleteBayarTarget(null)
            fetchDetail()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
            setDeleteBayarTarget(null)
        } finally {
            setDeletingBayar(false)
        }
    }

    if (loading) return <div className="p-6 text-gray-500">Memuat...</div>
    if (!data) return <div className="p-6 text-red-500">Invoice tidak ditemukan.</div>

    const bisaBayar = data.status === 'diverifikasi' && sisa > 0
    const initial = data.vendor?.nama_vendor?.charAt(0).toUpperCase() ?? 'I'
    const mulaiEdit = () => {
        setPpnPersen(persenDariNominal(Number(data.dpp) || 0, Number(data.ppn) || 0))
        setPphPersen(persenDariNominal(Number(data.dpp) || 0, Number(data.pph) || 0))
        setBiaya((data.biaya_tambahan ?? []).map(b => ({ nama: b.nama, nominal: String(Math.round(b.nominal)) })))
        setEditing(true)
    }
    const langkahAlur = LANGKAH_INVOICE_VENDOR[
        data.status === 'draft'
            ? (data.approval_aktif === false ? 'draft_tanpa_approval' : 'draft')
            : data.status === 'diverifikasi'
                ? `diverifikasi_${data.status_pembayaran}`
                : data.status
    ]

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <button type="button" onClick={() => router.push(ROUTES.INVOICE_VENDOR)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
                    <HiArrowLeft className="text-xl" />
                </button>
                <div>
                    <h3 className="font-bold font-mono">{data.nomor_invoice}</h3>
                    <p className="text-gray-500 text-sm mt-0.5">{data.vendor?.nama_vendor ?? 'Invoice vendor'}</p>
                </div>
            </div>

            {!editing && (
                <PanelAlurStatus
                    judul="Alur Invoice Vendor"
                    alat={(
                        <Tooltip title="Log Approval">
                            <span className={KELAS_IKON_LOG_APPROVAL} onClick={() => setLogOpen(true)}>
                                <HiOutlineClipboardList className="text-lg" />
                            </span>
                        </Tooltip>
                    )}
                    tahap={TAHAP_INVOICE_VENDOR}
                    status={data.status}
                    statusLabel={data.status === 'diverifikasi' && data.status_pembayaran !== 'belum'
                        ? (BAYAR_LABEL[data.status_pembayaran] ?? data.status_pembayaran)
                        : (STATUS_LABEL[data.status] ?? data.status)}
                    kelasIkon={data.status === 'diverifikasi' && data.status_pembayaran !== 'belum'
                        ? (BAYAR_TAG[data.status_pembayaran] ?? 'bg-gray-100 text-gray-600')
                        : (STATUS_TAG[data.status] ?? 'bg-gray-100 text-gray-600')}
                    tahapAktif={data.status === 'diverifikasi' && data.status_pembayaran === 'sebagian' ? 3 : undefined}
                    tahapGagal={data.status === 'ditolak' ? 1 : undefined}
                    gagal={data.status === 'dibatalkan' ? 'Invoice ini telah dibatalkan dan tidak bisa diproses lebih lanjut.' : undefined}
                    selesai={data.status === 'diverifikasi' && data.status_pembayaran === 'lunas'}
                    catatan={data.status === 'dibatalkan'
                        ? [{
                            warna: 'merah',
                            judul: `Dibatalkan${data.dibatalkan_oleh_nama ? ` oleh ${data.dibatalkan_oleh_nama}` : ''}${data.dibatalkan_pada ? ` · ${dayjs(data.dibatalkan_pada).format('DD MMM YYYY HH:mm')}` : ''}`,
                            isi: data.alasan_batal ? `“${data.alasan_batal}”` : undefined,
                        }]
                        : data.status === 'ditolak' && data.catatan_verifikasi
                            ? [{ warna: 'merah', judul: 'Invoice ditolak approver — perlu revisi', isi: `“${data.catatan_verifikasi}”` }]
                            : []}
                    langkah={langkahAlur}
                    aksi={data.status === 'dibatalkan' ? undefined : (
                        <>
                            {data.bisa_dibatalkan && (
                                <Button size="sm" variant="plain" className={KELAS_TOMBOL_BATAL} icon={<HiOutlineBan />}
                                    onClick={() => { setAlasanBatal(''); setBatalOpen(true) }}>
                                    Batalkan Invoice
                                </Button>
                            )}
                            {data.status === 'ditolak' && (
                                <Button size="sm" variant="solid" icon={<HiOutlinePencilAlt />} onClick={mulaiEdit}>
                                    Perbaiki Invoice
                                </Button>
                            )}
                            {data.status === 'draft' && (data.approval_aktif === false ? (
                                <Button size="sm" variant="solid" icon={<HiOutlineBadgeCheck />} onClick={() => setVerifikasiLangsungOpen(true)}>
                                    Verifikasi
                                </Button>
                            ) : (
                                <Button size="sm" variant="solid" icon={<HiOutlinePaperAirplane />} onClick={() => setAjukanOpen(true)}>
                                    Ajukan Approval
                                </Button>
                            ))}
                        </>
                    )}
                />
            )}

            <Card>
                {!editing ? (
                    <>
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 font-bold text-xl flex-shrink-0 select-none">
                                    {initial}
                                </div>
                                <div>
                                    <p className="font-semibold text-base text-gray-800 dark:text-gray-100 leading-tight font-mono">{data.nomor_invoice}</p>
                                    <p className="text-sm text-gray-500 mt-1">{data.vendor?.nama_vendor ?? 'Invoice vendor'}</p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2 flex-shrink-0">
                                {data.status === 'dibatalkan' ? (
                                    <Tag className={STATUS_TAG.dibatalkan}>{STATUS_LABEL.dibatalkan}</Tag>
                                ) : (
                                    <Tag className={BAYAR_TAG[data.status_pembayaran] ?? 'bg-gray-100 text-gray-600'}>
                                        {BAYAR_LABEL[data.status_pembayaran] ?? data.status_pembayaran}
                                    </Tag>
                                )}
                                <Tooltip title="Cetak PDF">
                                    <span
                                        className={`cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-300 dark:hover:bg-red-500/30 transition-colors ${downloadingPdf ? 'opacity-50 pointer-events-none' : ''}`}
                                        onClick={handleExportPdf}
                                    >
                                        <PiFilePdfDuotone className="text-lg" />
                                    </span>
                                </Tooltip>
                                {(data.status === 'draft' || data.status === 'ditolak') && (
                                    <Tooltip title="Edit">
                                        <Button variant="solid" size="sm" icon={<HiOutlinePencilAlt />} onClick={mulaiEdit} />
                                    </Tooltip>
                                )}
                            </div>
                        </div>
                        <div className="my-5 border-t border-gray-100 dark:border-gray-700" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                            {([
                                {
                                    label: 'Vendor',
                                    value: data.vendor
                                        ? <Link href={ROUTES.VENDOR_DETAIL(data.vendor.id_vendor)} className="text-blue-500 hover:underline">{data.vendor.nama_vendor}</Link>
                                        : <span className="text-gray-400">—</span>,
                                },
                                { label: 'Kontrak',         value: data.kontrak?.nomor_kontrak ?? <span className="text-gray-400">—</span> },
                                {
                                    label: 'Nilai Kontrak',
                                    value: data.kontrak ? (
                                        <>
                                            {formatRupiah(data.kontrak.nilai_kontrak)}
                                            {data.kontrak.sisa != null && (
                                                <span className="block text-xs font-normal text-gray-500 dark:text-gray-400 mt-0.5">
                                                    Sudah ditagih {formatRupiah(data.kontrak.total_ditagih ?? 0)} · sisa {formatRupiah(data.kontrak.sisa)}
                                                </span>
                                            )}
                                        </>
                                    ) : <span className="text-gray-400">—</span>,
                                },
                                { label: 'Tanggal Invoice', value: dayjs(data.tanggal_invoice).format('DD MMM YYYY') },
                                {
                                    label: 'Jatuh Tempo',
                                    value: data.jatuh_tempo
                                        ? <span className={dayjs(data.jatuh_tempo).isBefore(dayjs(), 'day') && data.status_pembayaran !== 'lunas' ? 'text-red-500' : ''}>{dayjs(data.jatuh_tempo).format('DD MMM YYYY')}</span>
                                        : <span className="text-gray-400">—</span>,
                                },
                                { label: 'No. PO', value: data.no_po ?? <span className="text-gray-400">—</span> },
                                { label: 'No. Kontrak', value: data.no_kontrak ?? <span className="text-gray-400">—</span> },
                                { label: 'Nopol', value: data.nopol ?? <span className="text-gray-400">—</span> },
                                { label: 'Tipe Kendaraan', value: data.tipe_kendaraan ?? <span className="text-gray-400">—</span> },
                                {
                                    label: 'Tipe Pembayaran',
                                    value: data.tipe_pembayaran
                                        ? `${tipePembayaranLabelMap[data.tipe_pembayaran] ?? data.tipe_pembayaran}${data.tipe_pembayaran === 'top' && data.top_hari ? ` (${data.top_hari} hari)` : ''}`
                                        : <span className="text-gray-400">—</span>,
                                },
                                {
                                    label: 'Periode',
                                    value: data.periode_dari && data.periode_sampai
                                        ? `${dayjs(data.periode_dari).format('DD MMM YYYY')} — ${dayjs(data.periode_sampai).format('DD MMM YYYY')}`
                                        : <span className="text-gray-400">—</span>,
                                },
                                { label: 'DPP',    value: formatRupiah(data.dpp) },
                                { label: 'PPN',    value: formatRupiah(data.ppn) },
                                { label: 'PPh',    value: formatRupiah(data.pph) },
                                ...((data.biaya_tambahan ?? []).length > 0 ? [{
                                    label: 'Biaya Tambahan',
                                    value: (
                                        <div className="flex flex-col gap-0.5">
                                            {(data.biaya_tambahan ?? []).map((b, i) => (
                                                <span key={b.id_invoice_vendor_biaya ?? i} className="flex justify-between gap-4">
                                                    <span>{b.nama}</span>
                                                    <span className="tabular-nums">{formatRupiah(b.nominal)}</span>
                                                </span>
                                            ))}
                                        </div>
                                    ),
                                }] : []),
                                { label: 'Total',  value: <span className="font-bold">{formatRupiah(data.total)}</span> },
                                { label: 'Keterangan', value: data.keterangan ?? <span className="text-gray-400">—</span> },
                                ...(data.catatan_verifikasi ? [{
                                    label: 'Catatan Verifikasi',
                                    value: <span className={data.status === 'ditolak' ? 'text-red-500' : ''}>{data.catatan_verifikasi}</span>,
                                }] : []),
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
                        <div className="mb-5">
                            <p className="font-semibold text-base text-gray-800 dark:text-gray-100">Edit Invoice Vendor</p>
                            <p className="text-sm text-gray-500 mt-0.5">
                                {data.status === 'ditolak'
                                    ? 'Perbarui data — setelah disimpan status kembali menjadi Draft'
                                    : 'Perbarui informasi invoice di bawah ini'}
                            </p>
                        </div>
                        <div className="border-t border-gray-100 dark:border-gray-700 mb-5" />
                        <form onSubmit={e => { e.preventDefault(); handleSave() }}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                            <FormItem label="Kontrak">
                                <Select isSearchable isClearable placeholder="Pilih kontrak (opsional)..."
                                    options={kontrakOptions}
                                    value={kontrakOptions.find(o => o.value === form.id_kontrak_vendor) ?? null}
                                    onChange={opt => {
                                        const kontrakBaru = kontrakList.find(k => k.id_kontrak_vendor === (opt?.value ?? '')) ?? null
                                        setForm(p => ({
                                            ...p,
                                            id_kontrak_vendor: opt?.value ?? '',
                                            no_po: kontrakBaru?.nomor_po ? kontrakBaru.nomor_po : (poKontrakTerpilih ? '' : p.no_po),
                                        }))
                                    }} />
                            </FormItem>
                            <FormItem label="Nomor Invoice" asterisk invalid={!!formErrors.nomor_invoice} errorMessage={formErrors.nomor_invoice}>
                                <Input value={form.nomor_invoice} invalid={!!formErrors.nomor_invoice}
                                    onChange={e => setForm(p => ({ ...p, nomor_invoice: e.target.value }))} />
                            </FormItem>
                            <FormItem label="Tanggal Invoice" asterisk invalid={!!formErrors.tanggal_invoice} errorMessage={formErrors.tanggal_invoice}>
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.tanggal_invoice ? dayjs(form.tanggal_invoice).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, tanggal_invoice: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                            </FormItem>
                            <FormItem label="Jatuh Tempo">
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.jatuh_tempo ? dayjs(form.jatuh_tempo).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, jatuh_tempo: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                            </FormItem>
                            <FormItem label="No. PO"
                                extra={poKontrakTerpilih ? <span className="text-xs text-gray-400">Terisi otomatis dari PO kontrak terpilih</span> : undefined}>
                                <Input value={poKontrakTerpilih ?? form.no_po} disabled={!!poKontrakTerpilih}
                                    onChange={e => setForm(p => ({ ...p, no_po: e.target.value }))} />
                            </FormItem>
                            <FormItem label="No. Kontrak">
                                <Input value={form.no_kontrak} onChange={e => setForm(p => ({ ...p, no_kontrak: e.target.value }))} />
                            </FormItem>
                            <FormItem label="Nopol">
                                <Input value={form.nopol} onChange={e => setForm(p => ({ ...p, nopol: e.target.value }))} />
                            </FormItem>
                            <FormItem label="Tipe Kendaraan">
                                <Input value={form.tipe_kendaraan} onChange={e => setForm(p => ({ ...p, tipe_kendaraan: e.target.value }))} />
                            </FormItem>
                            <FormItem label="Tipe Pembayaran">
                                <div className="flex items-center gap-2">
                                    <div className="flex-1">
                                        <Select isSearchable={false} isClearable placeholder="Pilih tipe pembayaran..."
                                            options={tipePembayaranOptions}
                                            value={tipePembayaranOptions.find(o => o.value === form.tipe_pembayaran) ?? null}
                                            onChange={opt => setForm(p => ({
                                                ...p,
                                                tipe_pembayaran: opt?.value ?? '',
                                                top_hari: (opt?.value ?? '') === 'top' ? p.top_hari : '',
                                            }))} />
                                    </div>
                                    {form.tipe_pembayaran === 'top' && (
                                        <Input className="w-28" suffix="hari" placeholder="0"
                                            value={form.top_hari}
                                            onChange={e => setForm(p => ({ ...p, top_hari: e.target.value.replace(/\D/g, '') }))} />
                                    )}
                                </div>
                            </FormItem>
                            {/* Periode Dari/Sampai dinonaktifkan sementara — buka lagi kalau dibutuhkan:
                            <FormItem label="Periode Dari">
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.periode_dari ? dayjs(form.periode_dari).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, periode_dari: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                            </FormItem>
                            <FormItem label="Periode Sampai">
                                <DatePicker inputFormat="DD/MM/YYYY"
                                    value={form.periode_sampai ? dayjs(form.periode_sampai).toDate() : null}
                                    onChange={date => setForm(p => ({ ...p, periode_sampai: date ? dayjs(date).format('YYYY-MM-DD') : '' }))} />
                            </FormItem>
                            */}
                            <FormItem label="DPP" asterisk invalid={!!formErrors.dpp || !!pesanMelebihiKontrakEdit} errorMessage={pesanMelebihiKontrakEdit || formErrors.dpp}>
                                <Input prefix="Rp" placeholder="0" invalid={!!formErrors.dpp || !!pesanMelebihiKontrakEdit}
                                    value={form.dpp ? formatNum(Number(form.dpp)) : ''}
                                    onChange={e => setForm(p => ({ ...p, dpp: e.target.value.replace(/\D/g, '') }))} />
                                {sisaKontrakEdit !== null && !pesanMelebihiKontrakEdit && (
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                                        Sisa nilai kontrak di luar invoice ini: <span className="font-semibold tabular-nums">{formatRupiah(sisaKontrakEdit)}</span>
                                    </p>
                                )}
                            </FormItem>
                            <FormItem label="PPN" extra={<span className="text-xs text-gray-400">Isi persentase, nominal dihitung otomatis dari DPP</span>}>
                                <div className="flex items-center gap-2">
                                    <Input className="w-24" suffix="%" placeholder="0"
                                        value={ppnPersen}
                                        onChange={e => setPpnPersen(e.target.value.replace(/[^0-9.]/g, ''))} />
                                    <Input className="flex-1" prefix="Rp" placeholder="0" readOnly
                                        value={form.ppn ? formatNum(Number(form.ppn)) : ''} />
                                </div>
                            </FormItem>
                            <FormItem label="PPh" extra={<span className="text-xs text-gray-400">Isi persentase, nominal dihitung otomatis dari DPP</span>}>
                                <div className="flex items-center gap-2">
                                    <Input className="w-24" suffix="%" placeholder="0"
                                        value={pphPersen}
                                        onChange={e => setPphPersen(e.target.value.replace(/[^0-9.]/g, ''))} />
                                    <Input className="flex-1" prefix="Rp" placeholder="0" readOnly
                                        value={form.pph ? formatNum(Number(form.pph)) : ''} />
                                </div>
                            </FormItem>
                            <div className="sm:col-span-2">
                                <BiayaTambahanInput value={biaya} onChange={setBiaya} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg bg-gray-50 dark:bg-gray-800 px-4 py-3 mb-4 self-start">
                                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Total</span>
                                <span className="font-bold text-lg tabular-nums">{formatRupiah(totalEdit)}</span>
                            </div>
                            <div className="sm:col-span-2">
                                <FormItem label="Keterangan">
                                    <Input textArea rows={3} value={form.keterangan}
                                        onChange={e => setForm(p => ({ ...p, keterangan: e.target.value }))} />
                                </FormItem>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="plain" onClick={() => {
                                setEditing(false)
                                setForm(toFormState(data))
                                setFormErrors({})
                            }}>Kembali</Button>
                            <Button type="submit" variant="solid" loading={saving}>Simpan</Button>
                        </div>
                        </form>
                    </>
                )}
            </Card>

            {data.trip_terkait && data.trip_terkait.length > 0 && (
                <Card>
                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4">
                        Trip Terkait ({data.trip_terkait.length})
                    </p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-blue-50 dark:bg-blue-500/10">
                                <tr className="border-b border-gray-100 dark:border-gray-700">
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Tanggal</th>
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Nopol</th>
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Driver</th>
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Proyek</th>
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Rute</th>
                                    <th className="py-2.5 px-4 text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {data.trip_terkait.map(t => (
                                    <tr key={t.id_trip}>
                                        <td className="py-3 px-4 whitespace-nowrap text-gray-800 dark:text-gray-200">
                                            {dayjs(t.tanggal).format('DD MMM YYYY')}
                                        </td>
                                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{t.nopol ?? '—'}</td>
                                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{t.driver_nama ?? '—'}</td>
                                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                                            {t.kode_proyek ? `${t.kode_proyek} — ${t.nama_proyek}` : (t.nama_proyek ?? '—')}
                                        </td>
                                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{t.rute ?? '—'}</td>
                                        <td className="py-3 px-4">
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${TRIP_STATUS_CLASS[t.status] ?? 'bg-gray-100 text-gray-600'}`}>
                                                {TRIP_STATUS_LABEL[t.status] ?? t.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {data.periode_dari && data.periode_sampai && rekapKonsolidasi && (() => {
                const kontrakOtomatis = rekapKonsolidasi.ringkasan.kontrak.filter(k => k.nilai_seharusnya != null)
                const nilaiSeharusnya = kontrakOtomatis.reduce((acc, k) => acc + (k.nilai_seharusnya ?? 0), 0)
                const adaOtomatis = kontrakOtomatis.length > 0
                const selisih = data.total - (data.total_biaya_tambahan ?? 0) - nilaiSeharusnya
                const cocok = adaOtomatis && Math.abs(selisih) < 1
                return (
                    <Card>
                        <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Pencocokan Rekon Invoice</p>
                        <p className="text-xs text-gray-400 mb-4">
                            Rekap trip vendor selesai ber-laporan periode {dayjs(data.periode_dari).format('DD MMM YYYY')} — {dayjs(data.periode_sampai).format('DD MMM YYYY')}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Total Rit</p>
                                <p className="text-sm font-bold">{formatNum(rekapKonsolidasi.ringkasan.total_rit)} rit</p>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Nilai Seharusnya</p>
                                {adaOtomatis ? (
                                    <p className="text-sm font-bold">{formatRupiah(nilaiSeharusnya)}</p>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        hitung manual — {rekapKonsolidasi.ringkasan.kontrak.map(k => k.satuan ?? 'satuan belum diatur').join(', ') || 'tanpa trip'}
                                    </p>
                                )}
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Total Invoice</p>
                                <p className="text-sm font-bold">{formatRupiah(data.total)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Selisih</p>
                                {adaOtomatis ? (
                                    <p className={`text-sm font-bold ${cocok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                                        {cocok ? 'Cocok' : formatRupiah(selisih)}
                                    </p>
                                ) : (
                                    <p className="text-sm text-gray-400">—</p>
                                )}
                            </div>
                        </div>
                        <Link href={`${ROUTES.KONSOLIDASI_VENDOR}?vendor=${data.id_vendor}`}
                            className="inline-block text-blue-500 hover:underline text-xs mt-4">
                            Lihat rincian di Rekon Invoice
                        </Link>
                    </Card>
                )
            })()}

            <Card>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Riwayat Pembayaran</p>
                        <p className="text-xs text-gray-400 mt-0.5">Pembayaran diajukan lewat alur Proses Pembayaran — tercatat otomatis setelah ditransfer</p>
                    </div>
                    {bisaBayar ? (
                        <Button size="sm" variant="solid" icon={<HiPlusCircle />}
                            onClick={() => { setShowBayar(true); setBayarForm({ ...BAYAR_FORM_KOSONG }); setBayarErrors({}) }}>
                            Ajukan Pembayaran
                        </Button>
                    ) : (
                        <Tooltip title={data.status !== 'diverifikasi' ? 'Invoice belum diverifikasi' : 'Tagihan sudah lunas'}>
                            <span>
                                <Button size="sm" variant="solid" icon={<HiPlusCircle />} disabled>
                                    Ajukan Pembayaran
                                </Button>
                            </span>
                        </Tooltip>
                    )}
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-500 mb-1">Total Tagihan</p>
                        <p className="font-semibold text-sm tabular-nums">{formatRupiah(data.total)}</p>
                    </div>
                    <div className="rounded-lg p-3 bg-emerald-50 dark:bg-emerald-500/10">
                        <p className="text-xs text-gray-500 mb-1">Sudah Dibayar</p>
                        <p className="font-semibold text-sm tabular-nums text-emerald-600 dark:text-emerald-400">{formatRupiah(totalDibayar)}</p>
                    </div>
                    <div className="rounded-lg p-3 bg-amber-50 dark:bg-amber-500/10">
                        <p className="text-xs text-gray-500 mb-1">Sisa</p>
                        <p className="font-semibold text-sm tabular-nums text-amber-600 dark:text-amber-400">{formatRupiah(sisa)}</p>
                    </div>
                </div>

                {pembayaran.length === 0 && pengajuanBerjalan.length === 0 ? (
                    <p className="text-gray-400 text-sm py-6 text-center">Belum ada pembayaran tercatat</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-blue-50 dark:bg-blue-500/10">
                                <tr className="border-b border-gray-100 dark:border-gray-700">
                                    <th className="py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">Tanggal</th>
                                    <th className="py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">Nominal</th>
                                    <th className="py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">Metode</th>
                                    <th className="py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">Bank</th>
                                    <th className="py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">No. Referensi</th>
                                    <th className="py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-100 uppercase tracking-wide pr-4">Bukti</th>
                                    <th className="py-2.5" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {pengajuanBerjalan.map(p => {
                                    const alasan = p.status === 'ditolak' ? (p.alasan_ditolak ?? '').trim() : ''
                                    const adaAlasan = alasan !== '' && !['tolak', 'ditolak'].includes(alasan.toLowerCase())
                                    return (
                                        <Fragment key={p.id_pengajuan}>
                                            <tr className={`bg-gray-50/60 dark:bg-gray-800/40 ${adaAlasan ? 'border-b-0' : ''}`}>
                                                <td className="py-3 pr-4 whitespace-nowrap text-gray-800 dark:text-gray-200">
                                                    {dayjs(p.tanggal_pengajuan).format('DD MMM YYYY')}
                                                </td>
                                                <td className="py-3 pr-4 text-right tabular-nums font-semibold text-gray-800 dark:text-gray-200">
                                                    {formatRupiah(p.nominal)}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <Tag className={`${STATUS_PENGAJUAN_TAG[p.status as keyof typeof STATUS_PENGAJUAN_TAG] ?? 'bg-gray-100 text-gray-600'} font-semibold`}>
                                                        {STATUS_PENGAJUAN_LABEL[p.status as keyof typeof STATUS_PENGAJUAN_LABEL] ?? p.status}
                                                    </Tag>
                                                </td>
                                                <td className="py-3 pr-4"><span className="text-gray-400">—</span></td>
                                                <td className="py-3 pr-4 font-mono text-xs text-gray-600 dark:text-gray-400">{p.nomor_pengajuan}</td>
                                                <td className="py-3 pr-4"><span className="text-gray-400 text-xs">—</span></td>
                                                <td className="py-3 text-right whitespace-nowrap">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Tooltip title="Log Aktivitas">
                                                            <span
                                                                className="cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-500/20 dark:text-purple-300 dark:hover:bg-purple-500/30 transition-colors"
                                                                onClick={() => bukaLogPengajuan(p.id_pengajuan)}
                                                            >
                                                                <HiOutlineClipboardList className="text-lg" />
                                                            </span>
                                                        </Tooltip>
                                                    </div>
                                                </td>
                                            </tr>
                                            {adaAlasan && (
                                                <tr className="bg-gray-50/60 dark:bg-gray-800/40">
                                                    <td colSpan={7} className="pb-3">
                                                        <TeksLipat
                                                            teks={alasan}
                                                            awalan={<span className="font-semibold">Alasan ditolak:</span>}
                                                            className="w-0 min-w-full text-xs text-red-500 dark:text-red-400"
                                                        />
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    )
                                })}
                                {pembayaran.map(p => (
                                    <tr key={p.id_pembayaran_vendor}>
                                        <td className="py-3 pr-4 whitespace-nowrap text-gray-800 dark:text-gray-200">
                                            {dayjs(p.tanggal_bayar).format('DD MMM YYYY')}
                                        </td>
                                        <td className="py-3 pr-4 text-right tabular-nums font-semibold text-gray-800 dark:text-gray-200">
                                            {formatRupiah(p.nominal)}
                                        </td>
                                        <td className="py-3 pr-4">
                                            <Tag className="bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                                {METODE_LABEL[p.metode] ?? p.metode}
                                            </Tag>
                                        </td>
                                        <td className="py-3 pr-4 text-gray-600 dark:text-gray-400">{p.bank_pengirim ?? <span className="text-gray-400">—</span>}</td>
                                        <td className="py-3 pr-4 font-mono text-xs text-gray-600 dark:text-gray-400">{p.no_referensi ?? <span className="text-gray-400">—</span>}</td>
                                        <td className="py-3 pr-4">
                                            {p.url_bukti
                                                ? <a href={p.url_bukti} onClick={klik(p.url_bukti, 'Bukti pembayaran', 'bukti-pembayaran')} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline text-xs">Lihat</a>
                                                : <span className="text-gray-400 text-xs">—</span>}
                                        </td>
                                        <td className="py-3 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-2">
                                                {p.no_referensi != null && idPengajuanByNomor[p.no_referensi] && (
                                                    <Tooltip title="Log Aktivitas">
                                                        <span
                                                            className="cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-500/20 dark:text-purple-300 dark:hover:bg-purple-500/30 transition-colors"
                                                            onClick={() => bukaLogPengajuan(idPengajuanByNomor[p.no_referensi as string])}
                                                        >
                                                            <HiOutlineClipboardList className="text-lg" />
                                                        </span>
                                                    </Tooltip>
                                                )}
                                                <Tooltip title="Cetak Kwitansi PDF">
                                                    <span
                                                        className={`cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30 transition-colors ${downloadingTermin === p.id_pembayaran_vendor ? 'opacity-50 pointer-events-none' : ''}`}
                                                        onClick={() => handleExportTermin(p.id_pembayaran_vendor)}
                                                    >
                                                        <HiOutlineDownload className="text-lg" />
                                                    </span>
                                                </Tooltip>
                                                {p.bisa_dihapus && (
                                                    <Tooltip title="Hapus">
                                                        <span
                                                            className="cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-500/30 transition-colors"
                                                            onClick={() => setDeleteBayarTarget(p)}
                                                        >
                                                            <HiOutlineTrash className="text-lg" />
                                                        </span>
                                                    </Tooltip>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {!editing && (
                    <div className="flex justify-end mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button type="button" variant="default" icon={<HiArrowLeft />} onClick={() => router.back()}>Kembali</Button>
                    </div>
                )}
            </Card>

            <Dialog isOpen={showBayar} onRequestClose={() => setShowBayar(false)} onClose={() => setShowBayar(false)} width={480}>
                <h5 className="font-bold mb-1">Ajukan Pembayaran</h5>
                <p className="text-sm text-gray-500 mb-4">{data.nomor_invoice} · Sisa tagihan {formatRupiah(sisa)}</p>
                <form onSubmit={e => { e.preventDefault(); handleSimpanBayar() }}>
                    <FormItem label="Nominal" asterisk invalid={!!bayarErrors.nominal} errorMessage={bayarErrors.nominal}
                        extra={<span className="text-xs text-gray-400">Sisa tagihan {formatRupiah(sisa)}</span>}>
                        <Input prefix="Rp" placeholder="0" invalid={!!bayarErrors.nominal}
                            value={bayarForm.nominal ? formatNum(Number(bayarForm.nominal)) : ''}
                            onChange={e => setBayarForm(p => ({ ...p, nominal: e.target.value.replace(/\D/g, '') }))} />
                    </FormItem>
                    <FormItem label="Catatan">
                        <Input textArea rows={2} placeholder="Contoh: termin pertama..."
                            value={bayarForm.catatan}
                            onChange={e => setBayarForm(p => ({ ...p, catatan: e.target.value }))} />
                    </FormItem>
                    <p className="text-xs text-gray-400">
                        Pengajuan masuk ke menu Proses Pembayaran (approval → verifikasi → transfer). Pembayaran tercatat otomatis di invoice ini setelah ditransfer.
                    </p>
                    <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button type="button" variant="plain" onClick={() => setShowBayar(false)}>Kembali</Button>
                        <Button type="submit" variant="solid" loading={savingBayar}>Ajukan</Button>
                    </div>
                </form>
            </Dialog>

            <ConfirmDialog isOpen={!!deleteBayarTarget} type="danger" title="Hapus Pembayaran"
                onClose={() => setDeleteBayarTarget(null)} onConfirm={handleDeleteBayar}
                confirmButtonProps={{ loading: deletingBayar }}>
                <p>Hapus pembayaran {deleteBayarTarget ? formatRupiah(deleteBayarTarget.nominal) : ''} tanggal {deleteBayarTarget ? dayjs(deleteBayarTarget.tanggal_bayar).format('DD MMM YYYY') : ''}? Status pembayaran invoice akan dihitung ulang.</p>
            </ConfirmDialog>

            <ConfirmDialog
                isOpen={verifikasiLangsungOpen}
                type="info"
                title="Verifikasi Invoice"
                confirmText="Ya, Verifikasi"
                cancelText="Batal"
                confirmButtonProps={{ loading: memverifikasi }}
                onClose={() => setVerifikasiLangsungOpen(false)}
                onCancel={() => setVerifikasiLangsungOpen(false)}
                onConfirm={async () => {
                    setMemverifikasi(true)
                    try {
                        await invoiceVendorService.ajukanApproval(id)
                        await fetchDetail()
                        toast.push(<Notification type="success" title="Invoice ditandai diverifikasi" />)
                    } catch (err) {
                        toast.push(<Notification type="danger" title={parseApiError(err)} />)
                    } finally {
                        setMemverifikasi(false)
                        setVerifikasiLangsungOpen(false)
                    }
                }}
            >
                <p className="text-sm">Approval invoice vendor sedang nonaktif, jadi <span className="font-semibold">{data.nomor_invoice}</span> akan langsung berstatus Diverifikasi tanpa melalui approver. Lanjutkan?</p>
            </ConfirmDialog>

            <ConfirmDialog
                isOpen={batalOpen}
                type="danger"
                title="Batalkan Invoice"
                confirmText="Ya, Batalkan"
                cancelText="Kembali"
                confirmButtonProps={{ loading: membatalkan, disabled: alasanBatal.trim().length < 3, customColorClass: () => 'bg-red-500 hover:bg-red-600 active:bg-red-700 text-white border-red-500' }}
                onClose={() => setBatalOpen(false)}
                onCancel={() => setBatalOpen(false)}
                onConfirm={async () => {
                    setMembatalkan(true)
                    try {
                        await invoiceVendorService.batalkan(id, alasanBatal.trim())
                        await fetchDetail()
                        toast.push(<Notification type="success" title="Invoice dibatalkan" />)
                        setBatalOpen(false)
                    } catch (err) {
                        toast.push(<Notification type="danger" title={parseApiError(err)} />)
                    } finally {
                        setMembatalkan(false)
                    }
                }}
            >
                <p className="text-sm mb-3">
                    Invoice <span className="font-semibold">{data.nomor_invoice}</span> akan dibatalkan. Invoice tetap tersimpan sebagai riwayat, trip yang terkait bisa ditagih lagi, dan nomor invoicenya bisa dipakai ulang.
                </p>
                <p className="text-sm font-semibold mb-1">Alasan pembatalan <span className="text-red-500">*</span></p>
                <Input textArea rows={3} maxLength={500} placeholder="Tuliskan alasan pembatalan..." value={alasanBatal} onChange={e => setAlasanBatal(e.target.value)} />
            </ConfirmDialog>

            <LogAktivitasKeuanganDialog
                isOpen={logPengajuanOpen}
                info={logPengajuanInfo}
                loading={logPengajuanLoading}
                onClose={() => setLogPengajuanOpen(false)}
            />

            <LogApprovalDialog
                isOpen={logOpen}
                onClose={() => setLogOpen(false)}
                kode="invoice_vendor"
                idReferensi={id}
                emptyMessage="Belum ada pengajuan approval untuk invoice ini — ajukan dari tombol Ajukan Approval."
            />

            <AjukanApprovalDialog
                isOpen={ajukanOpen}
                onClose={() => setAjukanOpen(false)}
                kode="invoice_vendor"
                idReferensi={id}
                nomor={data.nomor_invoice}
                onAjukan={async () => {
                    await invoiceVendorService.ajukanApproval(id)
                    await fetchDetail()
                }}
                onSukses={() => { }}
            />
        </div>
    )
}
