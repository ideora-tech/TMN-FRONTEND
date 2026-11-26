import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api.constant'

export type PosPsak = 'pelanggan' | 'pengembalian' | 'operasi_lain' | 'investasi' | 'pendanaan'

export interface KategoriPemasukanMaster {
    id_kategori_pemasukan: string
    kode: string
    nama: string
    pos_psak: PosPsak
    label_pos_psak: string
    sistem: boolean
    aktif: boolean
}

export interface KategoriPemasukanPayload {
    nama: string
    pos_psak: PosPsak
    aktif?: boolean
}

export interface OpsiKategoriPemasukan {
    kategori: KategoriPemasukanMaster[]
    pos_psak: { value: PosPsak; label: string }[]
}

export const kategoriPemasukanService = {
    async list(page = 1, limit = 10, search?: string, aktif?: '' | '1' | '0') {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PEMASUKAN, {
            params: { page, limit, search: search || undefined, aktif: aktif || undefined },
        })
        return data as { data: KategoriPemasukanMaster[]; meta: { page: number; total: number; totalPages: number; limit: number } }
    },
    /** Semua kategori (atau hanya yang aktif) + daftar baris laporan PSAK. */
    async opsi(hanyaAktif = false) {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PEMASUKAN_OPSI, { params: { aktif: hanyaAktif ? 1 : undefined } })
        return data.data as OpsiKategoriPemasukan
    },
    async get(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PEMASUKAN_DETAIL(id))
        return data.data as KategoriPemasukanMaster
    },
    async create(payload: KategoriPemasukanPayload) {
        const { data } = await axios.post(API_ENDPOINTS.KATEGORI_PEMASUKAN, payload)
        return data.data as KategoriPemasukanMaster
    },
    async update(id: string, payload: Partial<KategoriPemasukanPayload>) {
        const { data } = await axios.put(API_ENDPOINTS.KATEGORI_PEMASUKAN_DETAIL(id), payload)
        return data.data as KategoriPemasukanMaster
    },
    async delete(id: string) {
        await axios.delete(API_ENDPOINTS.KATEGORI_PEMASUKAN_DETAIL(id))
    },
}
