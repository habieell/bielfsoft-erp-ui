'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';

/* =========================
   Helpers
   ========================= */
const fmtIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(isFinite(n) ? n : 0);

type ItemRow = {
  id: string;
  jenis: string;
  tanggal: string;
  deskripsi: string;
  qty: number;
  harga: number;
  ppnPct: number; // PPN %
  lampiranUrl?: string;
};

const emptyItem = (): ItemRow => ({
  id: '',
  jenis: '',
  tanggal: '',
  deskripsi: '',
  qty: 1,
  harga: 0,
  ppnPct: 0,
  lampiranUrl: '',
});

export default function BiayaAdd() {
  const [loading, setLoading] = useState<'idle' | 'draft' | 'submit'>('idle');

  // ====== Header klaim / metadata
  const [idPengajuan, setIdPengajuan] = useState('PD-0001');
  const [tglPengajuan, setTglPengajuan] = useState<string>(new Date().toISOString().slice(0, 10));
  const [pemohon, setPemohon] = useState('Nadia Putri');
  const [departemen, setDepartemen] = useState('Finance');
  const [project, setProject] = useState('');
  const [costCenter, setCostCenter] = useState('');
  const [metodeBayar, setMetodeBayar] = useState<'Reimburse' | 'Corporate Card' | 'Advance'>(
    'Reimburse'
  );
  const [noAdvance, setNoAdvance] = useState('');
  const [bank, setBank] = useState('BCA');
  const [noRek, setNoRek] = useState('1234567890');
  const [atasNama, setAtasNama] = useState('Nadia Putri');

  // ====== Info perjalanan
  const [kotaAsal, setKotaAsal] = useState('Jakarta');
  const [kotaTujuan, setKotaTujuan] = useState('');
  const [tglBerangkat, setTglBerangkat] = useState('');
  const [tglPulang, setTglPulang] = useState('');
  const [tujuanDinas, setTujuanDinas] = useState('');

  // ====== Ringkasan vendor/nota
  const [vendor, setVendor] = useState('');
  const [noNota, setNoNota] = useState('');
  const [catatanUmum, setCatatanUmum] = useState('');

  // ====== Items
  const [items, setItems] = useState<ItemRow[]>([emptyItem()]);

  // ====== Hitung total
  const { subTotal, totalPpn, grandTotal } = useMemo(() => {
    let sub = 0;
    let ppn = 0;
    for (const it of items) {
      const line = (Number(it.qty) || 0) * (Number(it.harga) || 0);
      const linePpn = line * ((Number(it.ppnPct) || 0) / 100);
      sub += line;
      ppn += linePpn;
    }
    return { subTotal: sub, totalPpn: ppn, grandTotal: sub + ppn };
  }, [items]);

  // ====== Handlers
  const onAddItem = () => setItems((prev) => [...prev, emptyItem()]);
  const onRemoveItem = (id: string) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));

  const patch = <K extends keyof ItemRow>(id: string, k: K, v: ItemRow[K]) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [k]: v } : i)));

  const resetForm = () => {
    setLoading('idle');
    setProject('');
    setCostCenter('');
    setMetodeBayar('Reimburse');
    setNoAdvance('');
    setBank('BCA');
    setNoRek('1234567890');
    setAtasNama('Nadia Putri');
    setKotaAsal('Jakarta');
    setKotaTujuan('');
    setTglBerangkat('');
    setTglPulang('');
    setTujuanDinas('');
    setVendor('');
    setNoNota('');
    setCatatanUmum('');
    setItems([emptyItem()]);
  };

  const submit = (mode: 'draft' | 'submit') => {
    setLoading(mode);
    // Di real app: call API
    setTimeout(() => {
      // Payload contoh
      const payload = {
        header: {
          idPengajuan,
          tglPengajuan,
          pemohon,
          departemen,
          project,
          costCenter,
          metodeBayar,
          noAdvance: metodeBayar === 'Advance' ? noAdvance : undefined,
          bankInfo: metodeBayar === 'Reimburse' ? { bank, noRek, atasNama } : undefined,
        },
        trip: {
          kotaAsal,
          kotaTujuan,
          tglBerangkat,
          tglPulang,
          tujuanDinas,
        },
        invoice: { vendor, noNota },
        items,
        total: { subTotal, totalPpn, grandTotal },
        catatanUmum,
        status: mode === 'draft' ? 'DRAFT' : 'SUBMITTED',
      };
      // eslint-disable-next-line no-alert
      alert(
        `${mode === 'draft' ? 'Draft disimpan.' : 'Pengajuan dikirim.'}\n\n${JSON.stringify(payload, null, 2)}`
      );
      setLoading('idle');
    }, 700);
  };

  const disabledSubmit =
    !pemohon ||
    !tglPengajuan ||
    !kotaTujuan ||
    !tglBerangkat ||
    !tglPulang ||
    items.some((i) => !i.jenis || !i.tanggal || i.qty <= 0 || i.harga <= 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Klaim Biaya Dinas</h2>
        <Link href="/dinas/biaya">
          <Button variant="outline">← Kembali</Button>
        </Link>
      </div>

      {/* Section: Identitas Klaim */}
      <Card>
        <CardHeader className="px-5 py-4">
          <p className="text-muted-foreground text-sm">Identitas & preferensi pembayaran</p>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">ID Pengajuan</label>
            <Input value={idPengajuan} onChange={(e) => setIdPengajuan(e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tanggal Pengajuan</label>
            <Input
              type="date"
              value={tglPengajuan}
              onChange={(e) => setTglPengajuan(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Pemohon</label>
            <Input value={pemohon} onChange={(e) => setPemohon(e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Departemen</label>
            <Input value={departemen} onChange={(e) => setDepartemen(e.target.value)} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Proyek (opsional)</label>
            <Input
              placeholder="Contoh: Project X"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Cost Center (opsional)</label>
            <Input
              placeholder="Contoh: CC-200-FIN"
              value={costCenter}
              onChange={(e) => setCostCenter(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Metode Pembayaran</label>
            <Select value={metodeBayar} onValueChange={(v: any) => setMetodeBayar(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Reimburse">Reimburse</SelectItem>
                <SelectItem value="Corporate Card">Corporate Card</SelectItem>
                <SelectItem value="Advance">Advance</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {metodeBayar === 'Advance' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">No. Advance</label>
              <Input
                placeholder="ADV-0005"
                value={noAdvance}
                onChange={(e) => setNoAdvance(e.target.value)}
              />
            </div>
          )}

          {metodeBayar === 'Reimburse' && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bank</label>
                <Select value={bank} onValueChange={(v: any) => setBank(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih bank" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BCA">BCA</SelectItem>
                    <SelectItem value="Mandiri">Mandiri</SelectItem>
                    <SelectItem value="BNI">BNI</SelectItem>
                    <SelectItem value="BRI">BRI</SelectItem>
                    <SelectItem value="CIMB">CIMB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">No. Rekening</label>
                <Input value={noRek} onChange={(e) => setNoRek(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Atas Nama</label>
                <Input value={atasNama} onChange={(e) => setAtasNama(e.target.value)} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Section: Detail Perjalanan */}
      <Card>
        <CardHeader className="px-5 py-4">
          <p className="text-muted-foreground text-sm">Detail perjalanan dinas</p>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Kota Asal</label>
            <Input value={kotaAsal} onChange={(e) => setKotaAsal(e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Kota Tujuan</label>
            <Input value={kotaTujuan} onChange={(e) => setKotaTujuan(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tanggal Berangkat</label>
            <Input
              type="date"
              value={tglBerangkat}
              onChange={(e) => setTglBerangkat(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tanggal Pulang</label>
            <Input
              type="date"
              value={tglPulang}
              onChange={(e) => setTglPulang(e.target.value)}
              required
            />
          </div>
          <div className="col-span-full space-y-2">
            <label className="text-sm font-medium">Tujuan Dinas / Agenda</label>
            <Textarea
              rows={3}
              placeholder="Contoh: Meeting klien & presentasi proposal"
              value={tujuanDinas}
              onChange={(e) => setTujuanDinas(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Section: Info Vendor / Nota */}
      <Card>
        <CardHeader className="px-5 py-4">
          <p className="text-muted-foreground text-sm">Informasi vendor / dokumen</p>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Vendor (opsional)</label>
            <Input
              placeholder="Nama vendor / hotel / maskapai"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">No. Nota / Tiket (opsional)</label>
            <Input
              placeholder="No referensi"
              value={noNota}
              onChange={(e) => setNoNota(e.target.value)}
            />
          </div>
          <div className="col-span-full space-y-2">
            <label className="text-sm font-medium">Catatan Umum</label>
            <Textarea
              rows={3}
              placeholder="Keterangan lain (opsional)"
              value={catatanUmum}
              onChange={(e) => setCatatanUmum(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Section: Item Biaya */}
      <Card>
        <CardHeader className="px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">Rincian item biaya</p>
            <Button type="button" variant="outline" onClick={onAddItem}>
              + Tambah Baris
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <div className="min-w-[880px]">
              <div className="text-muted-foreground grid grid-cols-[160px,120px,1fr,90px,160px,100px,180px,80px] gap-3 border-b px-5 py-2 text-xs font-medium">
                <div>Jenis</div>
                <div>Tanggal</div>
                <div>Deskripsi</div>
                <div>Qty</div>
                <div>Harga Satuan (Rp)</div>
                <div>PPN %</div>
                <div>Lampiran (URL)</div>
                <div className="text-right">Aksi</div>
              </div>

              {items.map((it) => {
                const line = (Number(it.qty) || 0) * (Number(it.harga) || 0);
                const linePpn = line * ((Number(it.ppnPct) || 0) / 100);

                return (
                  <div
                    key={it.id}
                    className="grid grid-cols-[160px,120px,1fr,90px,160px,100px,180px,80px] items-start gap-3 border-b px-5 py-3 text-sm"
                  >
                    <Select value={it.jenis} onValueChange={(v) => patch(it.id, 'jenis', v)}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Pilih jenis" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Transport">Transport</SelectItem>
                        <SelectItem value="Akomodasi">Akomodasi</SelectItem>
                        <SelectItem value="Makan/Har">Makan/Har</SelectItem>
                        <SelectItem value="Penginapan">Penginapan</SelectItem>
                        <SelectItem value="Tiket">Tiket</SelectItem>
                        <SelectItem value="Lainnya">Lainnya</SelectItem>
                      </SelectContent>
                    </Select>

                    <Input
                      type="date"
                      value={it.tanggal}
                      onChange={(e) => patch(it.id, 'tanggal', e.target.value)}
                    />

                    <Input
                      placeholder="Deskripsi singkat"
                      value={it.deskripsi}
                      onChange={(e) => patch(it.id, 'deskripsi', e.target.value)}
                    />

                    <Input
                      type="number"
                      min={0}
                      step="1"
                      value={String(it.qty)}
                      onChange={(e) => patch(it.id, 'qty', Number(e.target.value))}
                    />

                    <Input
                      type="number"
                      min={0}
                      step="1000"
                      value={String(it.harga)}
                      onChange={(e) => patch(it.id, 'harga', Number(e.target.value))}
                    />

                    <Input
                      type="number"
                      min={0}
                      max={11}
                      step="1"
                      value={String(it.ppnPct)}
                      onChange={(e) => patch(it.id, 'ppnPct', Number(e.target.value))}
                    />

                    <Input
                      placeholder="https://…"
                      value={it.lampiranUrl}
                      onChange={(e) => patch(it.id, 'lampiranUrl', e.target.value)}
                    />

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="small"
                        onClick={() => onRemoveItem(it.id)}
                        disabled={items.length === 1}
                        title={items.length === 1 ? 'Minimal 1 baris' : 'Hapus baris'}
                      >
                        Hapus
                      </Button>
                    </div>

                    {/* Row footer (nilai line) */}
                    <div className="text-muted-foreground col-span-full -mt-1 grid grid-cols-2 gap-2 px-1 text-xs sm:grid-cols-4">
                      <div>Nilai: {fmtIDR(line)}</div>
                      <div>PPN: {fmtIDR(linePpn)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section: Ringkasan Total */}
      <Card>
        <CardHeader className="px-5 py-4">
          <p className="text-muted-foreground text-sm">Ringkasan total</p>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="text-muted-foreground text-xs">Subtotal</div>
            <div className="text-lg font-semibold">{fmtIDR(subTotal)}</div>
          </div>
          <div className="space-y-1">
            <div className="text-muted-foreground text-xs">PPN</div>
            <div className="text-lg font-semibold">{fmtIDR(totalPpn)}</div>
          </div>
          <div className="col-span-full space-y-1">
            <div className="text-muted-foreground text-xs">Grand Total</div>
            <div className="text-2xl font-bold">{fmtIDR(grandTotal)}</div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={resetForm} disabled={loading !== 'idle'}>
          Reset
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => submit('draft')}
          disabled={loading !== 'idle'}
        >
          {loading === 'draft' ? 'Menyimpan Draft…' : 'Simpan Draft'}
        </Button>
        <Button
          type="button"
          onClick={() => submit('submit')}
          disabled={loading !== 'idle' || disabledSubmit}
          title={disabledSubmit ? 'Lengkapi field wajib & item valid' : 'Kirim pengajuan'}
        >
          {loading === 'submit' ? 'Mengirim…' : 'Submit'}
        </Button>
      </div>
    </div>
  );
}
