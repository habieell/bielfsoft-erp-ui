'use client';

import React, { useState, useEffect } from 'react';
import { ICreateAssetFile, IAsset } from '@/types/assets';
import { Input } from '@/components/ui/input';
import { useGetAllAsset } from '@/api/assets';
import { FileText, ExternalLink } from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getLocal } from '@/utils/clientStorage';
import { ComboboxField } from '@/components/ui/comobox-field';

interface AddAssetFileFormProps {
  formData?: Partial<ICreateAssetFile>;
  onChange?: (data: Partial<ICreateAssetFile>) => void;
}

const STORAGE_KEY = 'add_asset_file_form';

export default function AddAssetFileForm({ formData, onChange }: AddAssetFileFormProps) {
  const [form, setForm] = useState<Partial<ICreateAssetFile>>(formData ?? {});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  /* ===== DATA ===== */
  const { assets } = useGetAllAsset();

  /* ===== LOAD DRAFT ===== */
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<ICreateAssetFile>;
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  /* ===== SAVE DRAFT */
  useEffect(() => {
    const safeForm = {
      ...form,
      file: undefined, // ❗ WAJIB
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeForm));
    onChange?.(form); // tetap kirim file ke parent
  }, [form, onChange]);

  /* ===== HANDLE PREVIEW URL */
  useEffect(() => {
    if (form.file instanceof File) {
      const url = URL.createObjectURL(form.file);
      setPreviewUrl(url);

      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setPreviewUrl(null);
    }
  }, [form.file]);

  const handleChange = <K extends keyof ICreateAssetFile>(
    field: K,
    value: ICreateAssetFile[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ASSET */}
      <div>
        <label className="mb-1 block text-sm font-medium">Asset</label>
        <ComboboxField<IAsset>
          value={form.asset_id ?? ''}
          items={assets ?? []}
          getValue={(item) => item.id}
          getLabel={(item) => `${item.name} (${item.asset_code})`}
          placeholder="Pilih asset"
          onChange={(val) => handleChange('asset_id', val)}
        />
      </div>

      {/* FILE TYPE */}
      <div>
        <label className="mb-1 block text-sm font-medium">File Type</label>
        <Select
          value={form.file_type}
          onValueChange={(val) => handleChange('file_type', val as any)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih tipe file" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="INVOICE">Faktur</SelectItem>
            <SelectItem value="WARRANTY">Garansi</SelectItem>
            <SelectItem value="HANDOVER_FORM">Form Handover</SelectItem>
            <SelectItem value="PHOTO">Foto</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* DESCRIPTION */}
      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <Textarea
          value={form.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="description"
          className="min-h-[120px]"
        />
      </div>

      {/* FILE UPLOAD */}
      <div>
        <label className="mb-1 block text-sm font-medium">Upload File</label>

        <Input
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleChange('file', file);
            }
          }}
        />

        {/* PREVIEW */}
        {form.file instanceof File && (
          <div className="mt-3 flex items-center justify-between rounded-md border p-3">
            <div className="flex items-center gap-2 overflow-hidden">
              <FileText className="h-4 w-4 text-gray-500" />
              <span className="truncate text-sm">{form.file.name}</span>
            </div>

            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
              >
                Lihat
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
