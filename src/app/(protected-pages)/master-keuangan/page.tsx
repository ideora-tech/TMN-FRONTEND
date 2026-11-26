'use client'
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Tabs from '@/components/ui/Tabs'
import KategoriPemasukanList from '../kategori-pemasukan/KategoriPemasukanList'
import KategoriPengajuanList from '../kategori-pengajuan/KategoriPengajuanList'

const TABS = [
    { value: 'kategori-pemasukan', label: 'Kategori Pemasukan' },
    { value: 'kategori-pengajuan', label: 'Kategori Pengajuan' },
] as const
type TabValue = (typeof TABS)[number]['value']

function Isi() {
    const router = useRouter()
    const params = useSearchParams()
    const tabParam = params.get('tab')
    const activeTab: TabValue = TABS.some(t => t.value === tabParam) ? (tabParam as TabValue) : TABS[0].value

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h3 className="font-bold">Master Keuangan</h3>
                <p className="text-gray-500 text-sm mt-0.5">Kategori pemasukan Kas Bank dan kategori pengajuan pengeluaran</p>
            </div>
            <Tabs value={activeTab} onChange={val => router.replace(`/master-keuangan?tab=${val}`)}>
                <Tabs.TabList>
                    {TABS.map(t => <Tabs.TabNav key={t.value} value={t.value}>{t.label}</Tabs.TabNav>)}
                </Tabs.TabList>
                <div className="mt-4">
                    <Tabs.TabContent value="kategori-pemasukan"><KategoriPemasukanList tampilJudul={false} /></Tabs.TabContent>
                    <Tabs.TabContent value="kategori-pengajuan"><KategoriPengajuanList tampilJudul={false} /></Tabs.TabContent>
                </div>
            </Tabs>
        </div>
    )
}

export default function MasterKeuanganPage() {
    return (
        <Suspense fallback={<div className="p-6 text-gray-500">Memuat...</div>}>
            <Isi />
        </Suspense>
    )
}
