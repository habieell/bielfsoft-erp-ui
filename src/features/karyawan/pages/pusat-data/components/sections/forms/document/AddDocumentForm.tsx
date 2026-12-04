'use client';

import React, { useState, useEffect } from 'react';
import { ICreateDocument } from '@/types/employee';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type AddDocumentPayload = ICreateDocument & {
  file?: File | null;
};

interface AddDocumentFormProps {
  userId: string;
  formData?: AddDocumentPayload;
  onChange?: (data: AddDocumentPayload) => void;
}

export default function AddDocumentForm({ userId, formData, onChange }: AddDocumentFormProps) {
  const [form, setForm] = useState<AddDocumentPayload>(
    formData || {
      user_id: userId,
      document_type: 'KTP',
      document_number: '',
      file_url: null,
      file: null,
    }
  );

  const [previewFile, setPreviewFile] = useState<string | null>(null);

  useEffect(() => {
    if (formData) setForm(formData);
  }, [formData]);

  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof AddDocumentPayload>(
    field: K,
    value: AddDocumentPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleChange('file', file); // ✅ file disimpan terpisah
      setPreviewFile(URL.createObjectURL(file));
    }
  };

  return (
    <Card className="p-4">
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
            value={form.document_number}
            onChange={(e) => handleChange('document_number', e.target.value)}
          />
        </div>

        {/* ✅ Upload File */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Upload File Dokumen</label>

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
    </Card>
  );
}
