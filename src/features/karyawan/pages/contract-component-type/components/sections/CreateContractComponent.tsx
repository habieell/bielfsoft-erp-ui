'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { formatIDR, parseIDR } from '@/utils/format';
import { createComponentType } from '@/api/contract';
import { IContractComponentTypeForm } from '@/types/contract';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';

export default function CreateContractComponentTypePage() {
  const alert = useAlert();
  const router = useRouter();
  const [form, setForm] = useState<IContractComponentTypeForm>({
    display_order: 1,
    calc_basis: 'DAILY',
    is_addition: true,
    taxable: false,
    is_active: true,
    default_amount: 0,
    currency_code: 'IDR',
  });

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (!form.code || !form.name) {
      return alert.error('Kode dan Nama Komponen wajib diisi');
    }

    alert.confirm('Yakin ingin membuat komponen ini?', async () => {
      const payload: IContractComponentTypeForm = {
        ...form,
      };
      await createComponentType(payload);
      alert.success('Komponen payroll berhasil dibuat');
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* HEADER */}
      <Button
        size="small"
        variant="outline-general"
        onClick={() => router.push(`${paths.karyawan.kontrak.ContractComponentType.root}`)}
        className="mb-2"
      >
        ← Kembali
      </Button>
      <div>
        <h1 className="text-2xl font-semibold">Tambah Komponen Sallary</h1>
        <p className="text-sm text-black/50">
          Tambahkan komponen baru untuk perhitungan kontrak & payroll
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* LEFT */}
        <div className="space-y-6 md:col-span-2">
          {/* BASIC INFORMATION */}
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold text-black/70">Informasi Dasar</h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Kode Komponen</Label>
                <Input
                  placeholder="BASIC_SALARY"
                  value={form.code}
                  onChange={(e) => update('code', e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Nama Komponen</Label>
                <Input
                  placeholder="Gaji Pokok"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Kode Grup</Label>
                <Input
                  placeholder="SALARY"
                  value={form.group_code}
                  onChange={(e) => update('group_code', e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Grup Tampilan</Label>
                <Input
                  placeholder="Pendapatan"
                  value={form.display_group}
                  onChange={(e) => update('display_group', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Catatan</Label>
              <Textarea
                placeholder="Deskripsi tambahan (opsional)"
                value={form.note}
                onChange={(e) => update('note', e.target.value)}
              />
            </div>
          </Card>

          {/* CALCULATION */}
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold text-black/70">Pengaturan Perhitungan</h2>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1">
                <Label>Dasar Perhitungan</Label>
                <Select value={form.calc_basis} onValueChange={(v) => update('calc_basis', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DAILY">MONTHLY</SelectItem>
                    <SelectItem value="MONTHLY">DAILY</SelectItem>
                    <SelectItem value="ONCE">ONCE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Nilai Default</Label>
                <Input
                  inputMode="numeric"
                  value={formatIDR(form.default_amount)}
                  onChange={(e) => update('default_amount', parseIDR(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label>Mata Uang</Label>
                <Select value="IDR" disabled>
                  <SelectTrigger className="cursor-not-allowed bg-gray-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IDR">IDR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Urutan Tampilan</Label>
              <Input
                type="number"
                value={form.display_order}
                onChange={(e) => update('display_order', Number(e.target.value))}
              />
            </div>
          </Card>
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          <Card className="space-y-5 p-5">
            <h2 className="text-sm font-semibold text-black/70">Perilaku Payroll</h2>

            {/* ADDITION */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label>Komponen Penambah</Label>
                <p className="text-xs text-black/50">Menambah nilai gaji karyawan</p>
              </div>
              <Switch
                checked={form.is_addition}
                onCheckedChange={(v) => update('is_addition', v)}
              />
            </div>

            {/* TAXABLE */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label>Dikenakan Pajak</Label>
                <p className="text-xs text-black/50">Komponen dihitung sebagai objek pajak</p>
              </div>
              <Switch checked={form.taxable} onCheckedChange={(v) => update('taxable', v)} />
            </div>

            {/* ACTIVE */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label>Aktif</Label>
                <p className="text-xs text-black/50">Digunakan dalam perhitungan payroll</p>
              </div>
              <Switch checked={form.is_active} onCheckedChange={(v) => update('is_active', v)} />
            </div>

            {/* ACTION */}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline">Batal</Button>
              <Button variant="black" onClick={handleSubmit}>
                Simpan Komponen
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
