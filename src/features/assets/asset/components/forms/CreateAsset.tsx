'use client';

import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { ComboboxField } from '@/components/ui/comobox-field';
import { useGetAllCategories } from '@/api/assets';
import { paths } from '@/routes/paths';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { formatIDR, parseIDR } from '@/utils/format';

import { createAsset } from '@/api/assets';
import { ICreateAsset } from '@/types/assets';

const STORAGE_KEY = 'add_asset_form';

export default function CreateAssetPage() {
  const router = useRouter();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const { categories } = useGetAllCategories();

  const [form, setForm] = useState<Partial<ICreateAsset>>({});

  const categoryId = form.category_id ?? '';
  /* ================= LOAD DRAFT ================= */
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setForm((prev) => ({
          ...prev,
          ...JSON.parse(saved),
        }));
      } catch {}
    }
  }, []);

  /* ================= SAVE DRAFT ================= */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  /* ================= HANDLE CHANGE ================= */
  const handleChange = <K extends keyof ICreateAsset>(key: K, value: ICreateAsset[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /* ================= SUBMIT ================= */
  const onSubmit = async () => {
    if (!form.name || !form.asset_code || !form.category_id) {
      return alert.error('Field wajib belum lengkap.');
    }

    alert.confirm(`Simpan aset ${form.name}?`, async () => {
      setLoading(true);

      try {
        const payload = {
          ...form,
          quantity_total: Number(form.quantity_total),
          purchase_price: Number(form.purchase_price),
        };
        const res = await createAsset(payload);
        const ok =
          res?.code === 200 ||
          res?.code === 201 ||
          res?.status === 200 ||
          res?.status === 'success';

        if (ok) {
          alert.success('Aset berhasil dibuat');
          localStorage.removeItem(STORAGE_KEY);
          setForm({}); // penting
          router.replace(paths.assets.base);
        } else {
          alert.error(res?.message || 'Gagal membuat aset');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan pada server');
      } finally {
        setLoading(false);
      }
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tambah Aset</h1>

        <Button variant="outline-general" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      <Card className="space-y-8 p-6">
        {/* ================= IDENTITAS ================= */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Informasi Dasar</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Input
              value={form.name ?? ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Nama aset"
            />

            <Input
              value={form.asset_code ?? ''}
              onChange={(e) => handleChange('asset_code', e.target.value)}
              placeholder="Kode aset"
            />

            <Input
              value={form.serial_number ?? ''}
              onChange={(e) => handleChange('serial_number', e.target.value)}
              placeholder="Nomor serial"
            />

            <Input
              value={form.brand ?? ''}
              onChange={(e) => handleChange('brand', e.target.value)}
              placeholder="Merek"
            />

            <Input
              value={form.model ?? ''}
              onChange={(e) => handleChange('model', e.target.value)}
              placeholder="Model"
            />

            <Input
              value={form.supplier_name ?? ''}
              onChange={(e) => handleChange('supplier_name', e.target.value)}
              placeholder="Nama supplier"
            />
          </div>
        </div>

        {/* ================= KLASIFIKASI ================= */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Klasifikasi</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ComboboxField
              items={categories}
              value={categoryId}
              placeholder="Pilih kategori"
              searchPlaceholder="Cari nama kategori..."
              getValue={(c) => c.id}
              getLabel={(c) => `${c.name} - ${c.company?.name} - ${c.office?.name}`}
              onChange={(val) => handleChange('category_id', val)}
            />

            <Select
              value={form.tracking_mode ?? ''}
              onValueChange={(val) => handleChange('tracking_mode', val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Mode tracking" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PER_UNIT">Per Unit</SelectItem>
                <SelectItem value="BULK">Massal (Bulk)</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={form.condition ?? ''}
              onValueChange={(val) => handleChange('condition', val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Kondisi aset" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GOOD">Baik</SelectItem>
                <SelectItem value="MINOR_DAMAGE">Rusak Ringan</SelectItem>
                <SelectItem value="DAMAGED">Rusak</SelectItem>
                <SelectItem value="UNDER_REPAIR">Sedang Diperbaiki</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ================= STOK ================= */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Stok</h2>

          <Input
            type="number"
            value={form.quantity_total ?? ''}
            onChange={(e) => handleChange('quantity_total', Number(e.target.value))}
            placeholder="Jumlah total aset"
          />
        </div>

        {/* ================= PEMBELIAN ================= */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Informasi Pembelian</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Tanggal Beli */}
            <div className="space-y-1">
              <label className="text-muted-foreground text-sm font-medium">Tanggal Pembelian</label>
              <Input
                type="date"
                value={form.purchase_date ?? ''}
                onChange={(e) => handleChange('purchase_date', e.target.value)}
              />
            </div>

            {/* Harga */}
            <div className="space-y-1">
              <label className="text-muted-foreground text-sm font-medium">Harga Pembelian</label>
              <Input
                type="text"
                inputMode="numeric"
                value={form.purchase_price ? formatIDR(form.purchase_price) : ''}
                onChange={(e) => {
                  const parsed = parseIDR(e.target.value);
                  handleChange('purchase_price', parsed);
                }}
                placeholder="Masukkan harga"
              />
            </div>

            {/* Garansi */}
            <div className="space-y-1">
              <label className="text-muted-foreground text-sm font-medium">Garansi Berakhir</label>
              <Input
                type="date"
                value={form.warranty_expiry ?? ''}
                onChange={(e) => handleChange('warranty_expiry', e.target.value)}
              />
            </div>

            {/* Mata Uang */}
            <div className="space-y-1">
              <label className="text-muted-foreground text-sm font-medium">Mata Uang</label>
              <Input
                value={form.currency_code ?? ''}
                onChange={(e) => handleChange('currency_code', e.target.value)}
                placeholder="Contoh: IDR"
              />
            </div>
          </div>
        </div>

        {/* ================= DESKRIPSI ================= */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Deskripsi</h2>

          <Textarea
            value={form.description ?? ''}
            onChange={(e) => handleChange('description', e.target.value)}
            className="min-h-[120px]"
            placeholder="Tulis deskripsi aset..."
          />
        </div>

        {/* ================= ACTION ================= */}
        <div className="flex justify-end border-t pt-6">
          <Button onClick={onSubmit} disabled={loading} variant="black">
            {loading ? 'Menyimpan...' : 'Simpan Aset'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
