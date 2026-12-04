'use client';

import React, { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import { ComboboxField } from '@/components/ui/comobox-field';
import { useGetAllCategories, useGetOneAsset, editAsset } from '@/api/assets';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { paths } from '@/routes/paths';
import { formatIDR, parseIDR } from '@/utils/format';

import type { IUpdateAsset } from '@/types/assets';

interface Props {
  id: string;
}

export default function EditAsset({ id }: Props) {
  const router = useRouter();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const { categories } = useGetAllCategories();
  const { assetOne, assetOneError } = useGetOneAsset(id);

  const { register, handleSubmit, control, reset } = useForm<IUpdateAsset>({
    mode: 'onChange',
  });

  const [initialData, setInitialData] = useState<IUpdateAsset | null>(null);

  /* ================= HELPERS ================= */

  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T) => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  const nullableFields = new Set([
    'serial_number',
    'brand',
    'model',
    'supplier_name',
    'purchase_date',
    'purchase_price',
    'warranty_expiry',
    'currency_code',
    'description',
  ]);

  const cleanPayload = (obj: Record<string, any>) => {
    const result: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      if (value === undefined) continue;

      if (value === '') {
        if (nullableFields.has(key)) {
          result[key] = null;
        }
        continue;
      }

      result[key] = value;
    }

    return result;
  };

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    if (assetOneError) {
      alert.error('Gagal mengambil data aset');
      return;
    }

    // ⛔ penting: cegah reset berulang
    if (!assetOne || initialData) return;

    const normalized: IUpdateAsset = {
      name: assetOne.name ?? '',
      asset_code: assetOne.asset_code ?? '',
      serial_number: assetOne.serial_number ?? '',
      brand: assetOne.brand ?? '',
      model: assetOne.model ?? '',
      supplier_name: assetOne.supplier_name ?? '',
      category_id: assetOne.category?.id ?? '',
      tracking_mode: assetOne.tracking_mode ?? '',
      condition: assetOne.condition ?? '',
      quantity_total: assetOne.quantity_total ?? 0,
      purchase_date: assetOne.purchase_date?.split('T')[0],
      purchase_price: assetOne.purchase_price ?? 0,
      warranty_expiry: assetOne.warranty_expiry?.split('T')[0],
      currency_code: assetOne.currency_code ?? '',
      description: assetOne.description ?? '',
    };

    reset(normalized);
    setInitialData(normalized);
  }, [assetOne, assetOneError, initialData, reset, alert]);

  /* ================= SUBMIT ================= */

  const onSubmit = async (data: IUpdateAsset) => {
    alert.confirm(`Update aset ${data.name}?`, async () => {
      try {
        if (!initialData) return;
        setLoading(true);

        const changedOnly = getChangedFields(data, initialData);

        const payload = cleanPayload({
          ...changedOnly,
          quantity_total: Number(changedOnly.quantity_total),
          purchase_price: Number(changedOnly.purchase_price),
        });

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editAsset(id, payload);

        const ok = res?.code === 200 || res?.status === 200 || res?.status === 'success';

        if (ok) {
          alert.success('Aset berhasil diperbarui');
          router.push(`${paths.assets.base}`);
        } else {
          throw new Error(res?.message || 'Gagal update aset');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan');
      } finally {
        setLoading(false);
      }
    });
  };

  /* ================= UI ================= */

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit Aset</h1>

        <Button variant="outline-general" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      <Card className="space-y-8 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* ================= INFORMASI DASAR ================= */}
          <div>
            <h2 className="mb-4 text-lg font-semibold">Informasi Dasar</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Input {...register('name')} placeholder="Nama aset" />
              <Input {...register('asset_code')} placeholder="Kode aset" />
              <Input {...register('serial_number')} placeholder="Nomor serial" />
              <Input {...register('brand')} placeholder="Merek" />
              <Input {...register('model')} placeholder="Model" />
              <Input {...register('supplier_name')} placeholder="Nama supplier" />
            </div>
          </div>

          {/* ================= KLASIFIKASI ================= */}
          <div>
            <h2 className="mb-4 text-lg font-semibold">Klasifikasi</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Controller
                control={control}
                name="category_id"
                render={({ field }) => (
                  <ComboboxField
                    items={categories}
                    value={field.value}
                    placeholder="Pilih kategori"
                    searchPlaceholder="Cari kategori..."
                    getValue={(c) => c.id}
                    getLabel={(c) => `${c.name} - ${c.company?.name} - ${c.office?.name}`}
                    onChange={field.onChange}
                  />
                )}
              />

              <Controller
                control={control}
                name="tracking_mode"
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger>
                      <SelectValue placeholder="Mode tracking" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PER_UNIT">Per Unit</SelectItem>
                      <SelectItem value="BULK">Bulk</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />

              <Controller
                control={control}
                name="condition"
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger>
                      <SelectValue placeholder="Kondisi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GOOD">Baik</SelectItem>
                      <SelectItem value="MINOR_DAMAGE">Rusak Ringan</SelectItem>
                      <SelectItem value="DAMAGED">Rusak</SelectItem>
                      <SelectItem value="UNDER_REPAIR">Perbaikan</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          {/* ================= STOK ================= */}
          <div>
            <h2 className="mb-4 text-lg font-semibold">Stok</h2>

            <Input
              type="number"
              {...register('quantity_total', { valueAsNumber: true })}
              placeholder="Jumlah"
            />
          </div>

          {/* ================= PEMBELIAN ================= */}
          <div>
            <h2 className="mb-4 text-lg font-semibold">Pembelian</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input type="date" {...register('purchase_date')} />

              <Controller
                control={control}
                name="purchase_price"
                render={({ field }) => (
                  <Input
                    value={field.value ? formatIDR(field.value) : ''}
                    onChange={(e) => field.onChange(parseIDR(e.target.value))}
                    placeholder="Harga"
                  />
                )}
              />

              <Input type="date" {...register('warranty_expiry')} />

              <Input {...register('currency_code')} placeholder="IDR" />
            </div>
          </div>

          {/* ================= DESKRIPSI ================= */}
          <div>
            <h2 className="mb-4 text-lg font-semibold">Deskripsi</h2>

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <Textarea
                  {...field}
                  value={field.value || ''}
                  onChange={(e) => field.onChange(e.target.value)}
                />
              )}
            />
          </div>

          {/* ================= ACTION ================= */}
          <div className="flex justify-end border-t pt-6">
            <Button type="submit" disabled={loading} className="bg-black text-white">
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
