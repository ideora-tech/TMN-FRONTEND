import { KategoriPengajuan, StatusPengajuan, StatusApproval } from '@/services/arusKas.service'

export const KATEGORI_LABEL: Record<string, string> = {
    uang_jalan: 'Uang Jalan',
    legalitas:  'Legalitas',
    perawatan:  'Perawatan',
    sparepart:  'Sparepart',
    penggajian: 'Penggajian',
    pembelian_aset:      'Pembelian Aset',
    pembayaran_pinjaman: 'Pembayaran Pinjaman',
    pembayaran_vendor:   'Pembayaran Vendor',
    pengadaan:  'Pengadaan',
    kasbon:     'Kasbon',
    pengisian_kas_kecil: 'Pengisian Petty Cash',
    tambal_ban: 'Tambal Ban',
    cuci_mobil: 'Cuci Mobil',
    lainnya:    'Lainnya',
}

export const KATEGORI_OPTIONS_FORM: { value: KategoriPengajuan; label: string }[] = [
    { value: 'legalitas',  label: 'Legalitas' },
    { value: 'perawatan',  label: 'Perawatan' },
    { value: 'pembelian_aset',      label: 'Pembelian Aset' },
    { value: 'pembayaran_pinjaman', label: 'Pembayaran Pinjaman' },
    { value: 'lainnya',    label: 'Lainnya' },
]

export const KATEGORI_OPTIONS_FILTER: { value: KategoriPengajuan; label: string }[] =
    Object.entries(KATEGORI_LABEL).map(([value, label]) => ({ value: value as KategoriPengajuan, label }))

export const PENERIMA_LABEL: Partial<Record<KategoriPengajuan, string>> = {
    uang_jalan: 'Supir',
    sparepart:  'Supplier',
    perawatan:  'Armada',
    pembayaran_vendor: 'Vendor',
    pengadaan: 'Supplier',
    kasbon: 'Karyawan',
    pengisian_kas_kecil: 'Tujuan',
    tambal_ban: 'Supir',
    cuci_mobil: 'Supir',
}

export const STATUS_LABEL: Record<StatusPengajuan, string> = {
    diajukan:          'Diajukan',
    dicek:             'Menunggu Persetujuan Transfer',
    menunggu_approval: 'Menunggu Approval',
    disetujui:         'Disetujui',
    siap_transfer:     'Siap Dibayar',
    ditolak:           'Ditolak',
    ditransfer:        'Dibayar',
}

export const STATUS_TAG: Record<StatusPengajuan, string> = {
    diajukan:          'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-300',
    dicek:             'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-100',
    menunggu_approval: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
    disetujui:         'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-100',
    siap_transfer:     'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-100',
    ditolak:           'bg-red-100 text-red-500 dark:bg-red-500/20 dark:text-red-100',
    ditransfer:        'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-100',
}

export const MAKS_ALASAN_TOLAK = 500

export const STATUS_APPROVAL_LABEL: Record<StatusApproval, string> = {
    menunggu:  'Menunggu',
    disetujui: 'Disetujui',
    ditolak:   'Ditolak',
}

export const STATUS_APPROVAL_TAG: Record<StatusApproval, string> = {
    menunggu:  'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-300',
    disetujui: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-100',
    ditolak:   'bg-red-100 text-red-500 dark:bg-red-500/20 dark:text-red-100',
}

/** Nama kategori: utamakan label dari backend (master Kategori Pengajuan), lalu label sistem, lalu kodenya. */
export const labelKategoriPengajuan = (kode: string | null | undefined, labelServer?: string | null) =>
    labelServer || (kode ? KATEGORI_LABEL[kode] ?? kode.replace(/_/g, ' ') : '')
