export const ROUTES = {
    HOME:     '/',
    UBAH_PASSWORD: '/ubah-password',
    SIGN_IN:  '/sign-in',

    KLIEN:        '/klien',
    KLIEN_BARU:   '/klien/baru',
    KLIEN_DETAIL: (id: string) => `/klien/${id}`,

    PROYEK:        '/project',
    PROYEK_BARU:   '/project/baru',
    PROYEK_DETAIL: (id: string) => `/project/${id}`,

    DASHBOARD_ARMADA: '/dashboard-armada',

    ARMADA:        '/armada',
    ARMADA_BARU:   '/armada/baru',
    ARMADA_DETAIL: (id: string) => `/armada/${id}`,
    PERAWATAN_ARMADA: '/perawatan-armada',
    DOKUMEN_ARMADA:   '/dokumen-armada',
    DOKUMEN_ARMADA_BARU: '/dokumen-armada/baru',
    DOKUMEN_ARMADA_DETAIL: (id: string) => `/dokumen-armada/${id}`,
    DOKUMEN_ARMADA_PERPANJANG: (id: string) => `/dokumen-armada/${id}/perpanjang`,
    PERAWATAN_ARMADA_BARU:   '/perawatan-armada/baru',
    PERAWATAN_ARMADA_DETAIL: (id: string) => `/perawatan-armada/${id}`,
    JENIS_PERAWATAN:        '/perawatan-armada?tab=jenis',
    JENIS_PERAWATAN_BARU:   '/jenis-perawatan/baru',
    JENIS_PERAWATAN_DETAIL: (id: string) => `/jenis-perawatan/${id}`,
    INTERVAL_PERAWATAN:        '/perawatan-armada?tab=interval',
    INTERVAL_PERAWATAN_BARU:   '/interval-perawatan/baru',
    INTERVAL_PERAWATAN_DETAIL: (id: string) => `/interval-perawatan/${id}`,
    INTERVAL_PERAWATAN_JENIS:  (idJenis: string) => `/interval-perawatan/jenis/${idJenis}`,
    SPAREPART:              '/sparepart',
    SPAREPART_BARU:         '/sparepart/baru',
    SPAREPART_DETAIL:       (id: string) => `/sparepart/${id}`,
    SPAREPART_TAB_KATEGORI: '/sparepart?tab=kategori',
    SPAREPART_TAB_PAKET:    '/sparepart?tab=paket',

    KATEGORI_SPAREPART_BARU:   '/kategori-sparepart/baru',
    KATEGORI_SPAREPART_DETAIL: (id: string) => `/kategori-sparepart/${id}`,

    PAKET_PERAWATAN_SPAREPART_BARU:   '/paket-perawatan-sparepart/baru',
    PAKET_PERAWATAN_SPAREPART_DETAIL: (id: string) => `/paket-perawatan-sparepart/${id}`,

    SUPPLIER: '/supplier',

    PEMBELIAN_SPAREPART:         '/pembelian-sparepart',
    PEMBELIAN_SPAREPART_BARU:    '/pembelian-sparepart/baru',
    PEMBELIAN_SPAREPART_DETAIL:  (id: string) => `/pembelian-sparepart/${id}`,
    PEMBELIAN_SPAREPART_EDIT:    (id: string) => `/pembelian-sparepart/${id}/edit`,

    PERMINTAAN_PEMBELIAN:      '/permintaan-pembelian',
    PERMINTAAN_PEMBELIAN_BARU: '/permintaan-pembelian/baru',
    PERMINTAAN_PEMBELIAN_DETAIL: (id: string) => `/permintaan-pembelian/${id}`,
    PERMINTAAN_PEMBELIAN_EDIT: (id: string) => `/permintaan-pembelian/${id}/edit`,
    MASTER_BARANG:             '/master-barang',
    PENGADAAN:                 '/pengadaan',

    SHIFT:        '/shift',
    SHIFT_BARU:   '/shift/baru',
    SHIFT_DETAIL: (id: string) => `/shift/${id}`,

    SUPIR:        '/supir',
    SUPIR_BARU:   '/supir/baru',
    SUPIR_DETAIL: (id: string) => `/supir/${id}`,

    VENDOR:        '/vendor',
    VENDOR_BARU:   '/vendor/baru',
    VENDOR_DETAIL: (id: string) => `/vendor/${id}`,

    TRIP:        '/trip',
    TRIP_DETAIL: (id: string) => `/trip/${id}`,

    LAPORAN:        '/laporan',
    LAPORAN_BARU:   '/laporan/baru',
    LAPORAN_DETAIL: (id: string) => `/laporan/${id}`,

    FAKTUR:        '/faktur',
    FAKTUR_BARU:   '/faktur/baru',
    FAKTUR_DETAIL: (id: string) => `/faktur/${id}`,
    PIUTANG:       '/piutang',


    ARUS_KAS: '/arus-kas',
    PROSES_PEMBAYARAN: '/proses-pembayaran',
    UANG_JALAN:        '/uang-jalan',
    UANG_JALAN_BARU:   '/uang-jalan/baru',
    UANG_JALAN_DETAIL: (id: string) => `/uang-jalan/${id}`,
    UANG_JALAN_EDIT:   (id: string) => `/uang-jalan/${id}/edit`,
    KONFIGURASI_APPROVAL: '/konfigurasi-approval',
    PERSETUJUAN_SAYA: '/persetujuan-saya',

    KONSOLIDASI_KLIEN:     '/konsolidasi-klien',
    KONSOLIDASI_VENDOR:    '/konsolidasi-vendor',
    INVOICE_VENDOR:        '/invoice-vendor',
    INVOICE_VENDOR_BARU:   '/invoice-vendor/baru',
    INVOICE_VENDOR_DETAIL: (id: string) => `/invoice-vendor/${id}`,

    PENGGUNA:        '/pengguna',
    PENGGUNA_BARU:   '/pengguna/baru',
    PENGGUNA_DETAIL: (id: string) => `/pengguna/${id}`,

    PERAN:        '/peran',
    PERAN_BARU:   '/peran/baru',
    PERAN_DETAIL: (id: string) => `/peran/${id}`,

    JENIS_KENDARAAN:        '/jenis-kendaraan',
    JENIS_KENDARAAN_BARU:   '/jenis-kendaraan/baru',
    JENIS_KENDARAAN_DETAIL: (id: string) => `/jenis-kendaraan/${id}`,
    MASTER_KEUANGAN:           '/master-keuangan',
    KATEGORI_PEMASUKAN:        '/master-keuangan?tab=kategori-pemasukan',
    KATEGORI_PENGAJUAN:        '/master-keuangan?tab=kategori-pengajuan',
    KATEGORI_PENGAJUAN_BARU:   '/kategori-pengajuan/baru',
    KATEGORI_PENGAJUAN_DETAIL: (id: string) => `/kategori-pengajuan/${id}`,
    KATEGORI_PEMASUKAN_BARU:   '/kategori-pemasukan/baru',
    KATEGORI_PEMASUKAN_DETAIL: (id: string) => `/kategori-pemasukan/${id}`,
    TIPE_PEMBAYARAN:        '/tipe-pembayaran',
    TIPE_PEMBAYARAN_BARU:   '/tipe-pembayaran/baru',
    TIPE_PEMBAYARAN_DETAIL: (id: string) => `/tipe-pembayaran/${id}`,
    PERUSAHAAN_GRUP:        '/perusahaan-grup',
    PERUSAHAAN_GRUP_BARU:   '/perusahaan-grup/baru',
    PERUSAHAAN_GRUP_DETAIL: (id: string) => `/perusahaan-grup/${id}`,
    KOMPONEN_UANG_JALAN:        '/komponen-uang-jalan',
    KOMPONEN_UANG_JALAN_BARU:   '/komponen-uang-jalan/baru',
    KOMPONEN_UANG_JALAN_DETAIL: (id: string) => `/komponen-uang-jalan/${id}`,
    REKENING_PERUSAHAAN:        '/rekening-perusahaan',
    REKENING_PERUSAHAAN_BARU:   '/rekening-perusahaan/baru',
    REKENING_PERUSAHAAN_DETAIL: (id: string) => `/rekening-perusahaan/${id}`,
    JUDUL_PERMINTAAN:        '/judul-permintaan',
    JUDUL_PERMINTAAN_BARU:   '/judul-permintaan/baru',
    JUDUL_PERMINTAAN_DETAIL: (id: string) => `/judul-permintaan/${id}`,
    TIPE_PERMINTAAN:        '/judul-permintaan?tab=tipe',
    TIPE_PERMINTAAN_BARU:   '/tipe-permintaan/baru',
    TIPE_PERMINTAAN_DETAIL: (id: string) => `/tipe-permintaan/${id}`,

    LOKASI_KANTOR:        '/lokasi-kantor',
    LOKASI_KANTOR_BARU:   '/lokasi-kantor/baru',
    LOKASI_KANTOR_DETAIL: (id: string) => `/lokasi-kantor/${id}`,

    KONTRAK_VENDOR:        '/kontrak-vendor',
    KONTRAK_VENDOR_BARU:   '/kontrak-vendor/baru',
    KONTRAK_VENDOR_DETAIL: (id: string) => `/kontrak-vendor/${id}`,

    PERMINTAAN_VENDOR:        '/permintaan-vendor',
    PERMINTAAN_VENDOR_BARU:   '/permintaan-vendor/baru',
    PERMINTAAN_VENDOR_DETAIL: (id: string) => `/permintaan-vendor/${id}`,

    KETERSEDIAAN_VENDOR: '/ketersediaan-vendor',

    DEPARTEMEN:        '/departemen',
    DEPARTEMEN_BARU:   '/departemen/baru',
    DEPARTEMEN_DETAIL: (id: string) => `/departemen/${id}`,

    JABATAN:        '/jabatan',
    JABATAN_BARU:   '/jabatan/baru',
    JABATAN_DETAIL: (id: string) => `/jabatan/${id}`,
    STRUKTUR_ORGANISASI: '/struktur-organisasi',

    KARYAWAN:        '/karyawan',
    KARYAWAN_BARU:   '/karyawan/baru',
    KARYAWAN_DETAIL: (id: string) => `/karyawan/${id}`,

    CUTI: '/cuti',
    ABSENSI: '/absensi',
    PAYROLL:            '/payroll',
    PAYROLL_DETAIL:     (id: string) => `/payroll/${id}`,
    PAYROLL_PENGATURAN: '/payroll/pengaturan',
    KASBON:        '/kasbon',
    KASBON_BARU:   '/kasbon/baru',
    KASBON_DETAIL: (id: string) => `/kasbon/${id}`,
    KASBON_EDIT:   (id: string) => `/kasbon/${id}/edit`,
    FEE_SUPIR:     '/fee-supir',

    PENUGASAN:        '/penugasan',
    PENUGASAN_DETAIL: (id: string) => `/penugasan/${id}`,

    JADWAL_SHIFT_SUPIR: '/jadwal-shift-supir',

    PERUSAHAAN:        '/perusahaan',
    PERUSAHAAN_BARU:   '/perusahaan/baru',
    PERUSAHAAN_DETAIL: (id: string) => `/perusahaan/${id}`,

    MENU_ADMIN:        '/menu-admin',
    MENU_ADMIN_BARU:   '/menu-admin/baru',
    MENU_ADMIN_DETAIL: (id: string) => `/menu-admin/${id}`,

    LOG_ERROR:        '/log-error',
    LOG_ERROR_DETAIL: (id: string) => `/log-error/${id}`,

    RUTE:        '/rute',
    RUTE_BARU:   '/rute/baru',
    RUTE_DETAIL: (id: string) => `/rute/${id}`,

    PENAWARAN:        '/penawaran',
    PENAWARAN_BARU:   '/penawaran/baru',
    PENAWARAN_DETAIL: (id: string) => `/penawaran/${id}`,

    ARMADA_VENDOR:        '/armada-vendor',
    ARMADA_VENDOR_BARU:   '/armada-vendor/baru',
    ARMADA_VENDOR_DETAIL: (id: string) => `/armada-vendor/${id}`,

    SUPIR_VENDOR:        '/supir-vendor',
    SUPIR_VENDOR_BARU:   '/supir-vendor/baru',
    SUPIR_VENDOR_DETAIL: (id: string) => `/supir-vendor/${id}`,

    LOKASI:        '/lokasi',
    LOKASI_BARU:   '/lokasi/baru',
    LOKASI_DETAIL: (id: string) => `/lokasi/${id}`,

    JENIS_BBM:        '/jenis-bbm',
    JENIS_BBM_BARU:   '/jenis-bbm/baru',
    JENIS_BBM_DETAIL: (id: string) => `/jenis-bbm/${id}`,

    PENUGASAN_VENDOR:      '/penugasan-vendor',
    PENUGASAN_VENDOR_BARU: '/penugasan-vendor/baru',
    PENUGASAN_VENDOR_DETAIL: (id: string) => `/penugasan-vendor/${id}`,

    EVALUASI_VENDOR: '/evaluasi-vendor',

    PARAMETER_BOK:        '/parameter-bok',
    PARAMETER_BOK_BARU:   '/parameter-bok/baru',
    PARAMETER_BOK_DETAIL: (id: string) => `/parameter-bok/${id}`,

    FORMAT_KODE: '/format-kode',

    KAS_KECIL:                   '/kas-kecil',
    KAS_KECIL_PENGISIAN_BARU:    '/kas-kecil/pengisian/baru',
    KAS_KECIL_PENGISIAN_DETAIL:  (id: string) => `/kas-kecil/pengisian/${id}`,
    KAS_KECIL_PENGISIAN_EDIT:    (id: string) => `/kas-kecil/pengisian/${id}/edit`,
    KAS_KECIL_PENGELUARAN_BARU:  '/kas-kecil/pengeluaran/baru',
    KAS_KECIL_PENGELUARAN_EDIT:  (id: string) => `/kas-kecil/pengeluaran/${id}/edit`,
    LAPORAN_PEMASUKAN:           '/laporan-pemasukan',
    LAPORAN_PENGELUARAN:         '/laporan-pengeluaran',
    REKAP_PAJAK:                 '/rekap-pajak',
} as const
