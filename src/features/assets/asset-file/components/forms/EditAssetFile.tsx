'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateAssetFile, IAsset } from '@/types/assets';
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
import { ComboboxField } from '@/components/ui/comobox-field';
import { cdnUrl } from '@/utils/cdn';

interface EditAssetFileFormProps {
  formData: Partial<IUpdateAssetFile>;
  onChange?: (data: Partial<IUpdateAssetFile>) => void;
}

export default function EditAssetFileForm({ formData, onChange }: EditAssetFileFormProps) {
  const [form, setForm] = useState<Partial<IUpdateAssetFile>>(formData);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { assets } = useGetAllAsset();

  /* ===== SYNC DATA ===== */
  useEffect(() => {
    setForm(formData);
  }, [formData]);

  /* ===== EMIT CHANGE ===== */
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  /* ===== HANDLE PREVIEW FILE BARU ===== */
  useEffect(() => {
    if (form.file instanceof File) {
      const url = URL.createObjectURL(form.file);
      setPreviewUrl(url);

      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [form.file]);

  const handleChange = <K extends keyof IUpdateAssetFile>(
    field: K,
    value: IUpdateAssetFile[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const existingFileUrl = cdnUrl(form.file_url);
  const existingFileName = form.file_name;

  return (
    <div className="flex flex-col gap-4">
      {/* ===== ASSET ===== */}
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

      {/* ===== FILE TYPE ===== */}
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

      {/* ===== DESCRIPTION ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <Textarea
          value={form.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          className="min-h-[120px]"
        />
      </div>

      {/* ===== FILE ===== */}
      <div className="space-y-3">
        <label className="block text-sm font-medium">File</label>

        {/* FILE LAMA */}
        {existingFileUrl && !form.file && (
          <div className="flex items-center justify-between rounded-md border p-3">
            <div className="flex items-center gap-2 overflow-hidden">
              <FileText className="h-4 w-4 text-gray-500" />
              <span className="truncate text-sm">{existingFileName || 'File lama'}</span>
            </div>

            <a
              href={existingFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
            >
              Lihat
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* UPLOAD BARU */}
        <Input
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleChange('file', file);
            }
          }}
        />

        <span className="text-[10px] text-gray-400">
          Upload file baru akan menggantikan file lama
        </span>

        {/* FILE BARU */}
        {form.file && (
          <div className="flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 p-3">
            <div className="flex items-center gap-2 overflow-hidden">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="truncate text-sm text-blue-700">{form.file.name}</span>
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
