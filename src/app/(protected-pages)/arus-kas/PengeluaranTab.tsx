'use client'
import { useCallback, useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { Card, Tag, Tooltip, Spinner, toast, Notification } from '@/components/ui'
import Select from '@/components/ui/Select'
import DataTable from '@/components/shared/DataTable'
import type { ColumnDef } from '@/components/shared/DataTable'
import { HiOutlineEye, HiOutlineExternalLink, HiOutlineClipboardList } from 'react-icons/hi'
import DetailPengajuanDialog from './DetailPengajuanDialog'
import { useLogPengajuan } from './useLogPengajuan'
import { parseApiError } from '@/utils/error.util'
import { formatRupiah } from '@/utils/formatNumber'
import { ROUTES } from '@/constants/route.constant'
import { arusKasService, PengajuanPengeluaran, StatusPengajuan } from '@/services/arusKas.service'
import { labelKategoriPengajuan, STATUS_LABEL, STATUS_TAG } from './pengajuanMeta'
import KartuRingkasan from './KartuRingkasan'

type Option = { value: string; label: string }

const STATUS_OPTIONS: Option[] = [
    { value: '', label: 'Semua Status' },
    ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
]

export default function PengeluaranTab() {
    const [list, setList]       = useState<PengajuanPengeluaran[]>([])
    const [loading, setLoading] = useState(false)
    const [statusFilter, setStatusFilter] = useState('')
    const [currentPage, setCurrentPage]   = useState(1)
    const [pageSize, setPageSize]         = useState(10)
    const [detailTarget, setDetailTarget] = useState<PengajuanPengeluaran | null>(null)
    const { bukaLog, dialogLog } = useLogPengajuan()

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const data = await arusKasService.listPengajuan(statusFilter ? (statusFilter as StatusPengajuan) : undefined, { sumberDana: 'rekening' })
            setList(data)
            setCurrentPage(1)
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setLoading(false)
        }
    }, [statusFilter])

    useEffect(() => { fetchData() }, [fetchData])

    const pagedList = list.slice((currentPage - 1) * pageSize, currentPage * pageSize)

    const columns: ColumnDef<PengajuanPengeluaran>[] = [
        {
            header: 'No', id: 'no', size: 50,
            cell: ({ row }) => (currentPage - 1) * pageSize + row.index + 1,
        },
        {
            header: 'Nomor', accessorKey: 'nomor_pengajuan', size: 160,
            cell: ({ row }) => {
                const p = row.original
                return (
                    <div className="flex flex-col gap-1">
                        <span className="font-mono font-semibold text-xs">{p.nomor_pengajuan}</span>
                        {p.id_trip && (
                            <a href={ROUTES.TRIP_DETAIL(p.id_trip)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300 cursor-pointer hover:opacity-80">
                                    Dari Trip <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_perawatan && (
                            <a href={p.id_armada_perawatan
                                ? `${ROUTES.PERAWATAN_ARMADA}?armada=${p.id_armada_perawatan}&detail=${p.id_perawatan}`
                                : ROUTES.PERAWATAN_ARMADA} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-teal-100 text-teal-600 dark:bg-teal-500/20 dark:text-teal-300 cursor-pointer hover:opacity-80">
                                    Dari Perawatan <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_permintaan_pembelian && (
                            <a href={ROUTES.PERMINTAAN_PEMBELIAN_DETAIL(p.id_permintaan_pembelian)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-300 cursor-pointer hover:opacity-80">
                                    Dari PR <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_pembelian && (
                            <a href={ROUTES.PEMBELIAN_SPAREPART_DETAIL(p.id_pembelian)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-lime-100 text-lime-600 dark:bg-lime-500/20 dark:text-lime-300 cursor-pointer hover:opacity-80">
                                    Dari Pembelian <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_periode && (
                            <a href={ROUTES.PAYROLL_DETAIL(p.id_periode)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300 cursor-pointer hover:opacity-80">
                                    Dari Payroll <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_uang_jalan && (
                            <a href={ROUTES.UANG_JALAN_DETAIL(p.id_uang_jalan)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300 cursor-pointer hover:opacity-80">
                                    Dari Uang Jalan <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_kasbon && (
                            <a href={ROUTES.KASBON_DETAIL(p.id_kasbon)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300 cursor-pointer hover:opacity-80">
                                    Dari Kasbon <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_pengisian_kas_kecil && (
                            <a href={ROUTES.KAS_KECIL_PENGISIAN_DETAIL(p.id_pengisian_kas_kecil)} target="_blank" rel="noreferrer" className="w-fit">
                                <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer hover:opacity-80">
                                    Dari Petty Cash <HiOutlineExternalLink className="text-xs" />
                                </Tag>
                            </a>
                        )}
                        {p.id_pengeluaran_supir && (
                            <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300">
                                Dari Aplikasi Supir
                            </Tag>
                        )}
                        {p.periode_dari && (
                            <Tag className="text-[10px] font-semibold inline-flex items-center gap-1 bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300">
                                Jadwal {dayjs(p.periode_dari).format('DD/MM')}–{dayjs(p.periode_sampai).format('DD/MM')}
                            </Tag>
                        )}
                    </div>
                )
            },
        },
        {
            header: 'Kategori', accessorKey: 'kategori', size: 120,
            cell: ({ row }) => labelKategoriPengajuan(row.original.kategori, row.original.label_kategori),
        },
        {
            header: 'Tanggal', accessorKey: 'tanggal_pengajuan', size: 120,
            cell: ({ row }) => dayjs(row.original.tanggal_pengajuan).format('DD MMM YYYY'),
        },
        { header: 'Penerima', accessorKey: 'penerima', size: 160 },
        {
            header: 'Nominal', accessorKey: 'nominal', size: 140,
            cell: ({ row }) => <span className="tabular-nums font-semibold">{formatRupiah(row.original.nominal)}</span>,
        },
        {
            header: 'Status', id: 'status', size: 150,
            cell: ({ row }) => {
                const p = row.original
                const tag = <Tag className={`text-xs font-semibold ${STATUS_TAG[p.status]}`}>{STATUS_LABEL[p.status]}</Tag>
                return p.status === 'ditolak' && p.alasan_ditolak ? <Tooltip title={p.alasan_ditolak}>{tag}</Tooltip> : tag
            },
        },
        {
            header: '', id: 'aksi', size: 100,
            cell: ({ row }) => (
                <div className="flex items-center justify-end gap-1">
                    <Tooltip title="Lihat Detail">
                        <span
                            className="cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30 transition-colors"
                            onClick={() => setDetailTarget(row.original)}>
                            <HiOutlineEye className="text-lg" />
                        </span>
                    </Tooltip>
                    <Tooltip title="Log Aktivitas Approval">
                        <span
                            className="cursor-pointer inline-flex items-center justify-center w-8 h-8 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-500/20 dark:text-purple-300 dark:hover:bg-purple-500/30 transition-colors"
                            onClick={() => bukaLog(row.original.id_pengajuan)}>
                            <HiOutlineClipboardList className="text-lg" />
                        </span>
                    </Tooltip>
                </div>
            ),
        },
    ]

    const totalKeluar = list.filter(p => p.status === 'ditransfer').reduce((s, p) => s + Number(p.nominal), 0)
    const totalBelum  = list.filter(p => p.status !== 'ditransfer' && p.status !== 'ditolak').reduce((s, p) => s + Number(p.nominal), 0)

    return (
        <div className="flex flex-col gap-4">
            <Card bodyClass="p-0">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-3">
                    <div className="w-full sm:w-48 shrink-0">
                        <Select
                            isSearchable={false}
                            options={STATUS_OPTIONS}
                            value={STATUS_OPTIONS.find(o => o.value === statusFilter) ?? STATUS_OPTIONS[0]}
                            onChange={opt => setStatusFilter((opt as Option | null)?.value ?? '')}
                        />
                    </div>
                    {loading && <Spinner size={20} />}
                    <span className="text-xs text-gray-500 dark:text-gray-400 sm:ml-auto">
                        Uang keluar dari bank hanya untuk pengisian Petty Cash. Pengajuan biaya dibayar dari Petty Cash — pantau di Proses Pembayaran.
                    </span>
                </div>
                <KartuRingkasan items={[
                    { label: 'Total Pengeluaran', nilai: totalKeluar, warna: 'red', catatan: 'sudah keluar dari bank' },
                    { label: 'Belum Dibayar', nilai: totalBelum, warna: 'amber', catatan: 'masih proses approval / transfer' },
                ]} />
                <DataTable
                    columns={columns}
                    data={pagedList as unknown[]}
                    loading={loading}
                    noData={!loading && list.length === 0}
                    pagingData={{ total: list.length, pageIndex: currentPage, pageSize }}
                    onPaginationChange={setCurrentPage}
                    onSelectChange={(size) => { setPageSize(size); setCurrentPage(1) }}
                />
            </Card>

            <DetailPengajuanDialog pengajuan={detailTarget} onClose={() => setDetailTarget(null)} readOnly />
            {dialogLog}
        </div>
    )
}
