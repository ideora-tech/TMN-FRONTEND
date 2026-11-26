import { redirect } from 'next/navigation'

/** Daftar ini berupa tab di halaman Master Keuangan. */
export default function Page() {
    redirect('/master-keuangan?tab=kategori-pengajuan')
}
