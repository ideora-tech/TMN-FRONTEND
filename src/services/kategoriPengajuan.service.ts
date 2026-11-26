import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api.constant'

export interface KategoriPengajuanMaster {
    id_kategori_pengajuan: string
    kode: string
    nama: string
    sistem: boolean
    aktif: boolean
}

export interface KategoriPengajuanPayload {
    nama: string
    aktif?: boolean
}

export const kategoriPengajuanService = {
    async list(page = 1, limit = 10, search?: string, aktif?: '' | '1' | '0') {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PENGAJUAN, {
            params: { page, limit, search: search || undefined, aktif: aktif || undefined },
        })
        return data as { data: KategoriPengajuanMaster[]; meta: { page: number; total: number; totalPages: number; limit: number } }
    },
    /** Kategori manual untuk dropdown form Tambah Pengajuan (atau semua bila hanyaAktif=false). */
    async opsi(hanyaAktif = false) {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PENGAJUAN_OPSI, { params: { aktif: hanyaAktif ? 1 : undefined } })
        return (data.data.kategori ?? []) as KategoriPengajuanMaster[]
    },
    async get(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.KATEGORI_PENGAJUAN_DETAIL(id))
        return data.data as KategoriPengajuanMaster
    },
    async create(payload: KategoriPengajuanPayload) {
        const { data } = await axios.post(API_ENDPOINTS.KATEGORI_PENGAJUAN, payload)
        return data.data as KategoriPengajuanMaster
    },
    async update(id: string, payload: Partial<KategoriPengajuanPayload>) {
        const { data } = await axios.put(API_ENDPOINTS.KATEGORI_PENGAJUAN_DETAIL(id), payload)
        return data.data as KategoriPengajuanMaster
    },
    async delete(id: string) {
        await axios.delete(API_ENDPOINTS.KATEGORI_PENGAJUAN_DETAIL(id))
    },
}
