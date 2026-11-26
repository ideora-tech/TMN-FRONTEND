'use client'
import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { Button, Dialog, FormItem, Input, toast, Notification } from '@/components/ui'
import DatePicker from '@/components/ui/DatePicker'
import { parseApiError } from '@/utils/error.util'
import { formatNum } from '@/utils/formatNumber'
import { arusKasService, SaldoAwalBank } from '@/services/arusKas.service'

type Props = {
    isOpen: boolean
    saldoAwal: SaldoAwalBank | null
    onClose: () => void
    onSaved: () => void
}

/** Atur saldo rekening bank per awal tanggal tertentu — titik awal hitungan saldo Kas Bank. */
export default function SaldoAwalBankDialog({ isOpen, saldoAwal, onClose, onSaved }: Props) {
    const [tanggal, setTanggal] = useState('')
    const [nominal, setNominal] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)
    const [menghapus, setMenghapus] = useState(false)

    useEffect(() => {
        if (!isOpen) return
        setTanggal(saldoAwal?.tanggal ?? dayjs().startOf('month').format('YYYY-MM-DD'))
        setNominal(saldoAwal ? String(Math.round(saldoAwal.nominal)) : '')
    }, [isOpen, saldoAwal])

    const simpan = async () => {
        setMenyimpan(true)
        try {
            await arusKasService.simpanSaldoAwalBank({ tanggal, nominal: Number(nominal) })
            toast.push(<Notification type="success" title="Saldo awal bank disimpan" />)
            onSaved()
            onClose()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenyimpan(false)
        }
    }

    const hapus = async () => {
        setMenghapus(true)
        try {
            await arusKasService.hapusSaldoAwalBank()
            toast.push(<Notification type="success" title="Saldo awal bank dihapus" />)
            onSaved()
            onClose()
        } catch (err) {
            toast.push(<Notification type="danger" title={parseApiError(err)} />)
        } finally {
            setMenghapus(false)
        }
    }

    return (
        <Dialog isOpen={isOpen} onRequestClose={onClose} onClose={onClose} width={480}>
            <h5 className="text-base font-semibold mb-1">Saldo Awal Bank</h5>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
                Isi sesuai rekening koran: saldo seluruh rekening bank perusahaan di awal tanggal yang dipilih,
                sebelum ada transaksi hari itu. Angka ini jadi titik awal hitungan saldo dan tidak dihitung sebagai pemasukan.
            </p>
            <form onSubmit={e => { e.preventDefault(); simpan() }}>
                <FormItem label="Per Tanggal" asterisk>
                    <DatePicker inputFormat="DD/MM/YYYY"
                        maxDate={new Date()}
                        value={tanggal ? dayjs(tanggal).toDate() : null}
                        onChange={date => setTanggal(date ? dayjs(date).format('YYYY-MM-DD') : '')} />
                </FormItem>
                <FormItem label="Saldo Rekening" asterisk>
                    <Input prefix="Rp" placeholder="0"
                        value={nominal ? formatNum(Number(nominal)) : ''}
                        onChange={e => setNominal(e.target.value.replace(/\D/g, ''))} />
                </FormItem>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    {saldoAwal && (
                        <Button type="button" variant="plain" className="text-red-600" loading={menghapus} onClick={hapus}>
                            Hapus
                        </Button>
                    )}
                    <div className="ml-auto flex gap-2">
                        <Button type="button" variant="plain" onClick={onClose}>Kembali</Button>
                        <Button type="submit" variant="solid" loading={menyimpan} disabled={!tanggal || nominal === ''}>
                            Simpan
                        </Button>
                    </div>
                </div>
            </form>
        </Dialog>
    )
}
