import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api.constant'

export type StatusOperasionalUnit = 'digunakan' | 'terjadwal' | 'selesai_digunakan' | 'belum_digunakan'

export interface ArmadaVendor {
    id_armada_vendor: string
    id_vendor: string
    nopol: string
    merk?: string | null
    jenis?: string | null
    id_jenis_kendaraan?: string | null
    nama_jenis_kendaraan?: string | null
    tahun?: number | null
    kapasitas?: string | null
    masa_berlaku_stnk?: string | null
    masa_berlaku_kir?: string | null
    harga_kontrak?: number | null
    id_kontrak_vendor?: string | null
    id_supir_vendor_default?: string | null
    nama_supir_default?: string | null
    telepon_supir_default?: string | null
    nomor_kontrak_terikat?: string | null
    status_kontrak?: string | null
    /** true = boleh dimasukkan ke kontrak baru (tanpa kontrak / kontraknya selesai, batal, dihapus) */
    bebas_kontrak?: boolean
    /** Diturunkan dari penugasan operasional */
    status_operasional?: StatusOperasionalUnit | null
    aktif: boolean
    nama_vendor?: string
    dibuat_pada?: string
    diubah_pada?: string
}

export const armadaVendorService = {
    async list(page = 1, limit = 15, idVendor?: string, search?: string) {
        const params: Record<string, string | number> = { page, limit }
        if (idVendor) params.id_vendor = idVendor
        if (search) params.search = search
        const { data } = await axios.get(API_ENDPOINTS.ARMADA_VENDOR, { params })
        return data as { data: ArmadaVendor[]; meta: { page: number; total: number; totalPages: number; limit: number } }
    },
    async get(id: string) {
        const { data } = await axios.get(API_ENDPOINTS.ARMADA_VENDOR_DETAIL(id))
        return data.data as ArmadaVendor
    },
    async create(payload: { id_vendor: string; nopol: string; merk?: string | null; jenis?: string | null; id_jenis_kendaraan?: string | null; tahun?: number | null; kapasitas?: string | null; masa_berlaku_stnk?: string | null; masa_berlaku_kir?: string | null; harga_kontrak?: number | null; id_kontrak_vendor?: string | null; id_supir_vendor_default?: string | null; aktif?: boolean }) {
        const { data } = await axios.post(API_ENDPOINTS.ARMADA_VENDOR, payload)
        return data.data as ArmadaVendor
    },
    async update(id: string, payload: Partial<ArmadaVendor>) {
        const { data } = await axios.put(API_ENDPOINTS.ARMADA_VENDOR_DETAIL(id), payload)
        return data.data as ArmadaVendor
    },
    async delete(id: string) {
        await axios.delete(API_ENDPOINTS.ARMADA_VENDOR_DETAIL(id))
    },
}
