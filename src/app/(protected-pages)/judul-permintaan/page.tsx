'use client'
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Tabs from '@/components/ui/Tabs'
import KategoriPermintaanList from './KategoriPermintaanList'
import TipePermintaanList from '../tipe-permintaan/TipePermintaanList'

const TABS = [
    { value: 'kategori', label: 'Kategori' },
    { value: 'tipe', label: 'Tipe' },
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
                <h3 className="font-bold">Kategori Permintaan</h3>
                <p className="text-gray-500 text-sm mt-0.5">Kategori (judul) permintaan pembelian beserta tipe yang menentukan bentuk form PR</p>
            </div>
            <Tabs value={activeTab} onChange={val => router.replace(`/judul-permintaan?tab=${val}`)}>
                <Tabs.TabList>
                    {TABS.map(t => <Tabs.TabNav key={t.value} value={t.value}>{t.label}</Tabs.TabNav>)}
                </Tabs.TabList>
                <div className="mt-4">
                    <Tabs.TabContent value="kategori"><KategoriPermintaanList tampilJudul={false} /></Tabs.TabContent>
                    <Tabs.TabContent value="tipe"><TipePermintaanList tampilJudul={false} /></Tabs.TabContent>
                </div>
            </Tabs>
        </div>
    )
}

export default function KategoriPermintaanPage() {
    return (
        <Suspense fallback={<div className="p-6 text-gray-500">Memuat...</div>}>
            <Isi />
        </Suspense>
    )
}
