import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api.constant'

export type EntitasKode =
    | 'proyek'
    | 'rute'
    | 'penawaran'
    | 'permintaan_vendor'
    | 'jabatan'
    | 'departemen'
    | 'jenis_kendaraan'
    | 'klien'
    | 'lokasi_kantor'
    | 'tipe_pembayaran'
    | 'vendor'
    | 'sparepart'
    | 'barang'
    | 'permintaan_pembelian'
    | 'purchase_order'
    | 'nik_supir'
    | 'kontrak_vendor'
    | 'kontrak_karyawan'
export type ResetKode = 'tidak' | 'bulanan' | 'tahunan'
/** standar: PREFIX-PERIODE-URUT · surat: URUT/PREFIX/BULAN/TAHUN */
export type FormatKode = 'standar' | 'surat'

export interface PengaturanKode {
    entitas: EntitasKode
    prefix: string
    panjang_digit: number
    reset: ResetKode
    format: FormatKode
    /** Placeholder yang boleh dipakai di prefix, mis. ['JENIS'] → {JENIS} */
    placeholder?: string[]
    tersimpan: boolean
}

export interface PengaturanKodePayload {
    prefix: string
    panjang_digit: number
    reset: ResetKode
}

export const pengaturanKodeService = {
    async list() {
        const { data } = await axios.get(API_ENDPOINTS.PENGATURAN_KODE)
        return data.data as PengaturanKode[]
    },
    async update(entitas: EntitasKode, payload: PengaturanKodePayload) {
        const { data } = await axios.put(API_ENDPOINTS.PENGATURAN_KODE_UPDATE(entitas), payload)
        return data.data as PengaturanKode
    },
}
