'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

/* ===== Types ===== */
export type DocType =
  | 'Slip Gaji'
  | 'SK Kerja'
  | 'Surat Pengalaman'
  | 'Surat Keterangan'
  | 'Lainnya';

export type Delivery = 'PDF' | 'Cetak';
export type Language = 'ID' | 'EN';

/* Payload khusus tiap dokumen */
export type SlipGajiPayload = {
  payrollMonth: string;
  payrollYear: string;
  delivery: Delivery;
};

export type SKKerjaPayload = {
  addressedTo: string;
  language: Language;
  delivery: Delivery;
  jobTitle?: string;
};

export type SuratPengalamanPayload = {
  addressedTo: string;
  language: Language;
  delivery: Delivery;
  lastPosition?: string;
  lengthOfService?: string; // ex: "3 tahun 2 bulan"
};

export type SuratKeteranganPayload = {
  addressedTo?: string;
  language: Language;
  delivery: Delivery;
  category: 'Aktif Bekerja' | 'Domisili' | 'Lainnya';
  customText?: string;
};

export type LainnyaPayload = {
  title: string;
  description: string;
  delivery: Delivery;
};

/* ====== Slip Gaji ====== */
export function SlipGajiForm({
  value,
  onChange,
}: {
  value: SlipGajiPayload;
  onChange: (v: SlipGajiPayload) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Bulan Payroll</div>
        <Select
          value={value.payrollMonth}
          onValueChange={(v) => onChange({ ...value, payrollMonth: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Bulan" />
          </SelectTrigger>
          <SelectContent className="max-h-56">
            {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Tahun</div>
        <Input
          value={value.payrollYear}
          onChange={(e) => onChange({ ...value, payrollYear: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
        <Select
          value={value.delivery}
          onValueChange={(v: Delivery) => onChange({ ...value, delivery: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Delivery" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PDF">PDF</SelectItem>
            <SelectItem value="Cetak">Cetak</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/* ====== SK Kerja ====== */
export function SKKerjaForm({
  value,
  onChange,
}: {
  value: SKKerjaPayload;
  onChange: (v: SKKerjaPayload) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
        <Input
          placeholder="Nama instansi (opsional)"
          value={value.addressedTo}
          onChange={(e) => onChange({ ...value, addressedTo: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
        <Select
          value={value.language}
          onValueChange={(v: Language) => onChange({ ...value, language: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Bahasa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ID">Indonesia</SelectItem>
            <SelectItem value="EN">English</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Jabatan (opsional)</div>
        <Input
          placeholder="Contoh: Software Engineer"
          value={value.jobTitle ?? ''}
          onChange={(e) => onChange({ ...value, jobTitle: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
        <Select
          value={value.delivery}
          onValueChange={(v: Delivery) => onChange({ ...value, delivery: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Delivery" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PDF">PDF</SelectItem>
            <SelectItem value="Cetak">Cetak</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/* ====== Surat Pengalaman ====== */
export function SuratPengalamanForm({
  value,
  onChange,
}: {
  value: SuratPengalamanPayload;
  onChange: (v: SuratPengalamanPayload) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
        <Input
          placeholder="Nama perusahaan/instansi (opsional)"
          value={value.addressedTo}
          onChange={(e) => onChange({ ...value, addressedTo: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
        <Select
          value={value.language}
          onValueChange={(v: Language) => onChange({ ...value, language: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Bahasa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ID">Indonesia</SelectItem>
            <SelectItem value="EN">English</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Posisi Terakhir</div>
        <Input
          placeholder="Contoh: Senior QA"
          value={value.lastPosition ?? ''}
          onChange={(e) => onChange({ ...value, lastPosition: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Masa Kerja</div>
        <Input
          placeholder="Contoh: 3 tahun 2 bulan"
          value={value.lengthOfService ?? ''}
          onChange={(e) => onChange({ ...value, lengthOfService: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
        <Select
          value={value.delivery}
          onValueChange={(v: Delivery) => onChange({ ...value, delivery: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Delivery" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PDF">PDF</SelectItem>
            <SelectItem value="Cetak">Cetak</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/* ====== Surat Keterangan ====== */
export function SuratKeteranganForm({
  value,
  onChange,
}: {
  value: SuratKeteranganPayload;
  onChange: (v: SuratKeteranganPayload) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Kategori</div>
        <Select
          value={value.category}
          onValueChange={(v: SuratKeteranganPayload['category']) =>
            onChange({ ...value, category: v })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Aktif Bekerja">Aktif Bekerja</SelectItem>
            <SelectItem value="Domisili">Domisili</SelectItem>
            <SelectItem value="Lainnya">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-2">
        <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada (opsional)</div>
        <Input
          placeholder="Nama instansi"
          value={value.addressedTo ?? ''}
          onChange={(e) => onChange({ ...value, addressedTo: e.target.value })}
        />
      </div>
      {value.category === 'Lainnya' && (
        <div className="sm:col-span-3">
          <div className="text-muted-foreground mb-1 text-xs">Teks keterangan</div>
          <Textarea
            rows={3}
            placeholder="Tuliskan redaksi keterangan yang diinginkan"
            value={value.customText ?? ''}
            onChange={(e) => onChange({ ...value, customText: e.target.value })}
          />
        </div>
      )}
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
        <Select
          value={value.language}
          onValueChange={(v: Language) => onChange({ ...value, language: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Bahasa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ID">Indonesia</SelectItem>
            <SelectItem value="EN">English</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
        <Select
          value={value.delivery}
          onValueChange={(v: Delivery) => onChange({ ...value, delivery: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Delivery" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PDF">PDF</SelectItem>
            <SelectItem value="Cetak">Cetak</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/* ====== Lainnya (custom) ====== */
export function LainnyaForm({
  value,
  onChange,
}: {
  value: LainnyaPayload;
  onChange: (v: LainnyaPayload) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <div className="text-muted-foreground mb-1 text-xs">Judul Dokumen</div>
        <Input
          placeholder="Contoh: Surat Keterangan Kerja Sementara"
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
        <Select
          value={value.delivery}
          onValueChange={(v: Delivery) => onChange({ ...value, delivery: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Delivery" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PDF">PDF</SelectItem>
            <SelectItem value="Cetak">Cetak</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-3">
        <div className="text-muted-foreground mb-1 text-xs">Deskripsi</div>
        <Textarea
          rows={3}
          placeholder="Jelaskan kebutuhan dokumen"
          value={value.description}
          onChange={(e) => onChange({ ...value, description: e.target.value })}
        />
      </div>
    </div>
  );
}
