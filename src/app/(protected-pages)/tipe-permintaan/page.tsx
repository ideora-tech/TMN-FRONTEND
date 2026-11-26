import { redirect } from 'next/navigation'

/** Daftar ini sekarang berupa tab di halaman gabungan. */
export default function Page() {
    redirect('/judul-permintaan?tab=tipe')
}
