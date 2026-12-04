'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateDocument } from '@/types/employee';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

type EditDocumentPayload = IUpdateDocument & {
  file?: File | null;
};

interface EditDocumentFormProps {
  userId: string;
  formData?: IUpdateDocument;
  onChange?: (data: EditDocumentPayload) => void;
}

export default function EditDocumentForm({ userId, formData, onChange }: EditDocumentFormProps) {
  const [form, setForm] = useState<EditDocumentPayload>({
    document_type: 'KTP',
    document_number: '',
    file_url: null,
    file: null,
    ...formData,
  });

  const [previewFile, setPreviewFile] = useState<string | null>(formData?.file_url || null);

  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
        user_id: userId,
        file: null,
      }));
      setPreviewFile(formData.file_url || null);
    }
  }, [formData, userId]);

  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof EditDocumentPayload>(
    field: K,
    value: EditDocumentPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleChange('file', file);
      setPreviewFile(URL.createObjectURL(file));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Tipe Dokumen */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tipe Dokumen</label>
        <Select
          value={form.document_type}
          onValueChange={(val) => handleChange('document_type', val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Tipe Dokumen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="KTP">KTP</SelectItem>
            <SelectItem value="NPWP">NPWP</SelectItem>
            <SelectItem value="BPJS_KESEHATAN">BPJS Kesehatan</SelectItem>
            <SelectItem value="BPJS_KETENAGAKERJAAN">BPJS Ketenagakerjaan</SelectItem>
            <SelectItem value="SIM">SIM</SelectItem>
            <SelectItem value="PASSPORT">Passport</SelectItem>
            <SelectItem value="KARTU_KELUARGA">Kartu Keluarga</SelectItem>
            <SelectItem value="IJAZAH_TERAKHIR">Ijazah Terakhir</SelectItem>
            <SelectItem value="TRANSKRIP_NILAI">Transkip Nilai</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Nomor Dokumen */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nomor Dokumen</label>
        <Input
          type="text"
          value={form.document_number ?? ''}
          onChange={(e) => handleChange('document_number', e.target.value)}
        />
      </div>

      {/* ✅ Upload File Baru */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Ganti File Dokumen (Optional)</label>

        <Input type="file" accept="image/*,.pdf" onChange={handleFileChange} />

        {previewFile && (
          <a
            href={previewFile}
            target="_blank"
            className="mt-2 inline-block text-sm text-blue-600 underline"
          >
            Preview Dokumen
          </a>
        )}
      </div>
    </div>
  );
}
