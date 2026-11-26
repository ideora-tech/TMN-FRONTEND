import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api.constant'
import { unduhDariApi } from '@/utils/unduhBerkas'
import type { PerawatanArmadaWithArmada } from './perawatanArmada.service'
import type { PembelianSparepart } from './pembelianSparepart.service'
import type { PayrollPeriode, RingkasanPayroll } from './payroll.service'
import type { InvoiceVendor } from './invoice-vendor.service'
import type { PermintaanPembelian } from './permintaanPembelian.service'
import type { UangJalan } from './uangJalan.service'
import type { Kasbon } from './kasbon.service'
import type { PengisianKasKecil } from './kasKecil.service'

export type StatusPengajuan = 'diajukan' | 'dicek' | 'menunggu_approval' | 'disetujui' | 'siap_transfer' | 'ditolak' | 'ditransfer'
export type StatusApproval = 'menunggu' | 'disetujui' | 'ditolak'
export type KeputusanApproval = 'setuju' | 'tolak'
/** Kategori sistem; kategori manual dari master Kategori Pengajuan berupa kode string lain. */
export type KategoriPengajuanSistem = 'uang_jalan' | 'legalitas' | 'perawatan' | 'sparepart' | 'penggajian' | 'pembelian_aset' | 'pembayaran_pinjaman' | 'pembayaran_vendor' | 'pengadaan' | 'kasbon' | 'pengisian_kas_kecil' | 'tambal_ban' | 'cuci_mobil' | 'lainnya'
export type KategoriPengajuan = KategoriPengajuanSistem | (string & {})
export type ArahArusKas = 'masuk' | 'keluar'
export type SumberArusKas =
    | 'faktur'
    | 'pengajuan_pengeluaran'
    | 'pembayaran_vendor'
    | 'pemasukan_manual'

/** Kode kategori pemasukan dari master Kategori Pemasukan. */
export type KategoriPemasukan = string

export interface RiwayatPengajuanKeuangan {
    status: string
    waktu: string | null
    oleh: string | null
    keterangan: string | null
}

export interface PengajuanKeuanganInfo {
    id_pengajuan: string
    nomor_pengajuan: string
    kategori?: string
    status: string
    alasan_ditolak?: string | null
    versi?: string
    nominal: number
    tanggal_pengajuan?: string | null
    tanggal_transfer?: string | null
    url_bukti?: string | null
    menunggu?: { tahap: 'approval' | 'transfer'; nama: string[] } | null
    periode?: { dari: string; sampai: string; tarif_per_hari: number; jumlah_hari: number } | null
    riwayat: RiwayatPengajuanKeuangan[]
}

export interface ApprovalPengajuan {
    id_pengguna: string
    nama: string
    status: StatusApproval
    catatan: string | null
    waktu_aksi: string | null
}

export interface ApprovalProgress {
    disetujui: number
    total: number
}

export interface PengajuanPengeluaran {
    id_pengajuan: string
    id_perusahaan: string
    /** Nama kategori (master Kategori Pengajuan / sistem) dari backend. */
    label_kategori?: string
    id_trip: string | null
    id_perawatan: string | null
    id_armada_perawatan?: string | null
    id_pembelian: string | null
    id_permintaan_pembelian?: string | null
    id_periode: string | null
    id_invoice_vendor?: string | null
    id_uang_jalan?: string | null
    id_kasbon?: string | null
    id_pengisian_kas_kecil?: string | null
    /** rekening = transfer bank (pengisian kas kecil & histori lama), kas_kecil = dibayar dari Kas Kecil */
    sumber_dana?: 'rekening' | 'kas_kecil'
    id_pengeluaran_supir?: string | null
    id_supir: string | null
    id_proyek: string | null
    periode_dari: string | null
    periode_sampai: string | null
    tarif_per_hari: number | string | null
    nomor_pengajuan: string
    kategori: KategoriPengajuan
    nominal: number
    tanggal_pengajuan: string
    penerima: string
    keterangan: string | null
    status: StatusPengajuan
    alasan_ditolak: string | null
    dicek_oleh: string | null
    dicek_pada: string | null
    disetujui_oleh: string | null
    disetujui_pada: string | null
    ditransfer_oleh: string | null
    ditransfer_pada: string | null
    tanggal_transfer: string | null
    url_bukti: string | null
    dibuat_pada: string
    diubah_pada: string | null
    approval: ApprovalPengajuan[]
    approval_transfer?: ApprovalPengajuan[]
    approval_progress: ApprovalProgress | null
    bisa_approve: boolean
}

export type PengajuanPayload = {
    kategori: KategoriPengajuan
    nominal: number
    tanggal_pengajuan: string
    penerima: string
    keterangan?: string | null
}

export interface ReferensiTransaksi {
    id: string
    label: string
}

export interface TransaksiArusKas {
    tanggal: string
    arah: ArahArusKas
    sumber: SumberArusKas
    kategori: KategoriPengajuan | KategoriPemasukan | null
    /** Nama kategori pemasukan manual (dari master); null untuk sumber lain. */
    label_kategori: string | null
    nominal: number
    referensi: ReferensiTransaksi
    keterangan: string | null
    url_bukti: string | null
    dapat_diubah: boolean
}

export interface RingkasanArusKas {
    total_pemasukan: number
    total_pengeluaran: number
    netto: number
    saldo_awal: number
    saldo_akhir: number
}

export interface SaldoAwalBank {
    tanggal: string
    nominal: number
}

export interface ArusKasRekap {
    ringkasan: RingkasanArusKas
    saldo_awal_bank: SaldoAwalBank | null
    transaksi: TransaksiArusKas[]
}

export interface PemasukanRow {
    jenis: 'invoice' | 'manual'
    id: string
    nomor: string
    kategori: KategoriPemasukan | null
    label_kategori: string | null
    tanggal: string
    nominal: number
    sumber_dana: string | null
    keterangan: string | null
    url_bukti: string | null
    dapat_diubah: boolean
}

export interface Pemasukan {
    id_pemasukan: string
    id_perusahaan: string
    nomor_pemasukan: string
    kategori: KategoriPemasukan
    tanggal: string
    nominal: number
    sumber_dana: string
    keterangan: string | null
    url_bukti: string | null
    dibuat_pada: string
    diubah_pada: string | null
}

export type PemasukanPayload = {
    kategori: KategoriPemasukan
    nominal: number
    tanggal: string
    sumber_dana: string
    keterangan?: string | null
}

function buildPengajuanFormData(payload: Partial<PengajuanPayload>, bukti?: File | null): FormData {
    const fd = new FormData()
    if (payload.kategori !== undefined) fd.append('kategori', payload.kategori)
    if (payload.nominal !== undefined) fd.append('nominal', String(payload.nominal))
    if (payload.tanggal_pengajuan !== undefined) fd.append('tanggal_pengajuan', payload.tanggal_pengajuan)
    if (payload.penerima !== undefined) fd.append('penerima', payload.penerima)
    if (payload.keterangan) fd.append('keterangan', payload.keterangan)
    if (bukti) fd.append('bukti', bukti)
    return fd
}

function buildPemasukanFormData(payload: Partial<PemasukanPayload>, bukti?: File | null): FormData {
    const fd = new FormData()
    if (payload.kategori !== undefined) fd.append('kategori', payload.kategori)
    if (payload.nominal !== undefined) fd.append('nominal', String(payload.nominal))
    if (payload.tanggal !== undefined) fd.append('tanggal', payload.tanggal)
    if (payload.sumber_dana !== undefined) fd.append('sumber_dana', payload.sumber_dana)
    if (payload.keterangan) fd.append('keterangan', payload.keterangan)
    if (bukti) fd.append('bukti', bukti)
    return fd
}

export type StatusPenugasanUangJalan = 'pending' | 'aktif' | 'selesai' | 'batal'

export interface PenugasanUangJalan {
    id_penugasan: string
    tanggal_tugas: string | null
    status: StatusPenugasanUangJalan
    sumber: string | null
    keterangan: string | null
    kode_proyek: string | null
    nama_proyek: string | null
    nama_rute: string | null
    nopol: string | null
}

export interface RincianUangJalan {
    nama_supir: string | null
    nama_proyek: string | null
    periode_dari: string | null
    periode_sampai: string | null
    tarif_per_hari: number | null
    /** Jumlah hari yang ditagihkan saat pengajuan dibuat (nominal ÷ tarif) */
    jumlah_hari_ditagih: number | null
    jumlah_penugasan: number
    jumlah_dibatalkan: number
    penugasan: PenugasanUangJalan[]
}

export interface RincianPayroll {
    periode: PayrollPeriode
    ringkasan: RingkasanPayroll
}

export interface PengeluaranSupir {
    id_pengeluaran_supir: string
    nomor: string
    jenis: string
    label_jenis: string
    tanggal: string
    nominal: number
    id_supir: string
    nama_supir: string | null
    nopol: string
    unit_vendor: boolean
    keterangan: string | null
    nama_bank: string | null
    nomor_rekening: string | null
    atas_nama_rekening: string | null
    foto: string[]
}

export type RincianSumberPengajuan =
    | { tipe: 'perawatan'; data: PerawatanArmadaWithArmada }
    | { tipe: 'pembelian'; data: PembelianSparepart }
    | { tipe: 'payroll'; data: RincianPayroll }
    | { tipe: 'uang_jalan'; data: RincianUangJalan }
    | { tipe: 'uang_jalan_manual'; data: UangJalan }
    | { tipe: 'kasbon'; data: Kasbon }
    | { tipe: 'pengisian_kas_kecil'; data: PengisianKasKecil }
    | { tipe: 'pengeluaran_supir'; data: PengeluaranSupir }
    | { tipe: 'invoice_vendor'; data: InvoiceVendor }
    | { tipe: 'permintaan_pembelian'; data: PermintaanPembelian }

export const arusKasService = {
    async getRekap(params?: { dari?: string; sampai?: string; arah?: ArahArusKas; sumber?: SumberArusKas }) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS, {
            params: {
                dari: params?.dari || undefined,
                sampai: params?.sampai || undefined,
                arah: params?.arah || undefined,
                sumber: params?.sumber || undefined,
            },
        })
        return data.data as ArusKasRekap
    },

    async exportExcel(params?: { dari?: string; sampai?: string; arah?: ArahArusKas; sumber?: SumberArusKas }) {
        await unduhDariApi(
            API_ENDPOINTS.ARUS_KAS_EXPORT_EXCEL,
            {
                dari: params?.dari || undefined,
                sampai: params?.sampai || undefined,
                arah: params?.arah || undefined,
                sumber: params?.sumber || undefined,
            },
            `arus-kas-${params?.dari || 'semua'}.xlsx`,
        )
    },

    async listPengajuan(status?: StatusPengajuan, opsi: { search?: string; kategori?: string; sumberDana?: 'rekening' } = {}) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PENGAJUAN, {
            params: {
                status: status || undefined,
                search: opsi.search || undefined,
                kategori: opsi.kategori || undefined,
                sumber_dana: opsi.sumberDana || undefined,
            },
        })
        return data.data as PengajuanPengeluaran[]
    },

    async getPengajuan(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_DETAIL(id))
        return data.data as PengajuanPengeluaran
    },

    async menungguApprovalSaya() {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_MENUNGGU_SAYA)
        return data.data as {
            pengajuan: PengajuanPengeluaran[]
            ringkasan: { jumlah: number; total_nominal: number }
        }
    },

    async riwayatPengajuan(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_RIWAYAT(id))
        return data.data as PengajuanKeuanganInfo
    },

    /** Rincian transaksi asal pengajuan — perawatan armada atau pembelian sparepart */
    async rincianSumberPengajuan(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_RINCIAN_SUMBER(id))
        return data.data as RincianSumberPengajuan
    },

    async createPengajuan(payload: PengajuanPayload, bukti?: File | null) {
        const body = bukti ? buildPengajuanFormData(payload, bukti) : payload
        const { data } = await axios.post(API_ENDPOINTS.ARUS_KAS_PENGAJUAN, body)
        return data.data as PengajuanPengeluaran
    },

    async updatePengajuan(id: string, payload: Partial<PengajuanPayload>, bukti?: File | null) {
        if (bukti) {
            const fd = buildPengajuanFormData(payload, bukti)
            fd.append('_method', 'PUT')
            const { data } = await axios.post(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_DETAIL(id), fd)
            return data.data as PengajuanPengeluaran
        }
        const { data } = await axios.put(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_DETAIL(id), payload)
        return data.data as PengajuanPengeluaran
    },

    async deletePengajuan(id: string) {
        await axios.delete(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_DETAIL(id))
    },

    async cek(id: string) {
        const { data } = await axios.patch(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_CEK(id))
        return { data: data.data as PengajuanPengeluaran, message: data.message as string }
    },

    async tolak(id: string, alasan: string) {
        const { data } = await axios.patch(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_TOLAK(id), { alasan })
        return data.data as PengajuanPengeluaran
    },

    async keputusanApproval(id: string, keputusan: KeputusanApproval, catatan?: string) {
        const { data } = await axios.patch(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_APPROVAL(id), {
            keputusan,
            catatan: catatan || undefined,
        })
        return data.data as PengajuanPengeluaran
    },

    async transfer(id: string, tanggal_transfer: string, bukti?: File | null) {
        if (bukti) {
            const fd = new FormData()
            fd.append('tanggal_transfer', tanggal_transfer)
            fd.append('bukti', bukti)
            fd.append('_method', 'PATCH')
            const { data } = await axios.post(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_TRANSFER(id), fd)
            return data.data as PengajuanPengeluaran
        }
        const { data } = await axios.patch(API_ENDPOINTS.ARUS_KAS_PENGAJUAN_TRANSFER(id), { tanggal_transfer })
        return data.data as PengajuanPengeluaran
    },

    async listPemasukan(params?: { dari?: string; sampai?: string; jenis?: 'invoice' | 'manual'; kategori?: KategoriPemasukan }) {
        const { data } = await axios.get(API_ENDPOINTS.ARUS_KAS_PEMASUKAN, {
            params: {
                dari: params?.dari || undefined,
                sampai: params?.sampai || undefined,
                jenis: params?.jenis || undefined,
                kategori: params?.kategori || undefined,
            },
        })
        return data.data as PemasukanRow[]
    },

    async createPemasukan(payload: PemasukanPayload, bukti?: File | null) {
        const body = bukti ? buildPemasukanFormData(payload, bukti) : payload
        const { data } = await axios.post(API_ENDPOINTS.ARUS_KAS_PEMASUKAN, body)
        return data.data as Pemasukan
    },

    async updatePemasukan(id: string, payload: Partial<PemasukanPayload>, bukti?: File | null) {
        if (bukti) {
            const fd = buildPemasukanFormData(payload, bukti)
            fd.append('_method', 'PUT')
            const { data } = await axios.post(API_ENDPOINTS.ARUS_KAS_PEMASUKAN_DETAIL(id), fd)
            return data.data as Pemasukan
        }
        const { data } = await axios.put(API_ENDPOINTS.ARUS_KAS_PEMASUKAN_DETAIL(id), payload)
        return data.data as Pemasukan
    },

    async deletePemasukan(id: string) {
        await axios.delete(API_ENDPOINTS.ARUS_KAS_PEMASUKAN_DETAIL(id))
    },

    async simpanSaldoAwalBank(payload: SaldoAwalBank) {
        const { data } = await axios.put(API_ENDPOINTS.ARUS_KAS_SALDO_AWAL_BANK, payload)
        return data.data as SaldoAwalBank
    },

    async hapusSaldoAwalBank() {
        await axios.delete(API_ENDPOINTS.ARUS_KAS_SALDO_AWAL_BANK)
    },
}
