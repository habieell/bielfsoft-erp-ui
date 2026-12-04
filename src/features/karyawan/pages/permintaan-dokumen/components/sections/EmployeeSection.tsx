'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Download,
  Plus,
  FileText,
  Receipt,
  IdCard,
  Stamp,
  FileQuestion,
  Paperclip,
  Trash2,
} from 'lucide-react';

/* ========= Types ========= */
type DocType = 'Slip Gaji' | 'SK Kerja' | 'Surat Pengalaman' | 'Surat Keterangan' | 'Lainnya';

type RequestStatus = 'pending' | 'process' | 'done' | 'rejected';

type Row = {
  id: string;
  docType: DocType;
  purpose: string;
  needSignature: 'Ya' | 'Tidak';
  delivery: 'PDF' | 'Cetak';
  dueDate: string; // YYYY-MM-DD
  createdAt: string; // YYYY-MM-DD
  status: RequestStatus;
  // meta spesifik
  payrollMonth?: string;
  payrollYear?: string;
  payrollNotes?: string;
  addressedTo?: string;
  language?: 'ID' | 'EN';
  positionTitle?: string;
  periodStart?: string;
  periodEnd?: string;
  statementType?: 'Aktif Bekerja' | 'Domisili' | 'Custom';
  customTitle?: string;
  attachments?: AttachmentItem[];
};

type AttachmentItem = {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
};

/* ========= Seed data ========= */
const INIT: Row[] = [
  {
    id: 'REQ-001',
    docType: 'Slip Gaji',
    purpose: 'Pengajuan KPR',
    needSignature: 'Tidak',
    delivery: 'PDF',
    dueDate: '2025-08-15',
    createdAt: '2025-08-10',
    status: 'pending',
    payrollMonth: '07',
    payrollYear: '2025',
    attachments: [],
  },
  {
    id: 'REQ-002',
    docType: 'SK Kerja',
    purpose: 'Visa application',
    needSignature: 'Ya',
    delivery: 'PDF',
    dueDate: '2025-08-20',
    createdAt: '2025-08-09',
    status: 'process',
    addressedTo: 'Embassy of Somewhere',
    language: 'EN',
    attachments: [],
  },
];

/* ========= Helpers ========= */
function today() {
  return new Date().toISOString().slice(0, 10);
}

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

/* ========= Reusable: Attachment uploader ========= */
function AttachmentUploader({
  items,
  onAdd,
  onRemove,
  helper = 'PDF/JPG/PNG, maks 5 file, tiap file ≤ 5MB.',
}: {
  items: AttachmentItem[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  helper?: string;
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-medium">Lampiran</div>
        <label className="hover:bg-muted inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm">
          <Paperclip className="h-4 w-4" />
          Tambah file
          <input
            type="file"
            multiple
            accept=".pdf,image/*"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              onAdd(files);
              e.currentTarget.value = '';
            }}
          />
        </label>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground text-xs">{helper}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{f.name}</div>
                <div className="text-muted-foreground text-xs">
                  {(f.size / 1024 / 1024).toFixed(2)} MB • {f.type}
                </div>
              </div>
              <Button variant="outline" size="small" onClick={() => onRemove(f.id)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Hapus
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ========= Badge ========= */
const StatusBadge = ({ s }: { s: RequestStatus }) => {
  const map: Record<RequestStatus, { label: string; variant: any }> = {
    pending: { label: 'Pending', variant: 'warning' },
    process: { label: 'Proses', variant: 'blue' },
    done: { label: 'Selesai', variant: 'green' },
    rejected: { label: 'Ditolak', variant: 'red' },
  };
  const { label, variant } = map[s];
  return (
    <Badge size="small" variant={variant} className="rounded-lg">
      {label}
    </Badge>
  );
};

/* ========= Page ========= */
export default function Page() {
  const [rows, setRows] = useState<Row[]>(INIT);

  /* ===== menu dokumen ===== */
  const [selectedDoc, setSelectedDoc] = useState<DocType>('SK Kerja');
  const docOptions: { key: DocType; label: DocType; icon: any; desc: string }[] = [
    { key: 'Slip Gaji', label: 'Slip Gaji', icon: Receipt, desc: 'Pilih bulan & tahun payroll.' },
    { key: 'SK Kerja', label: 'SK Kerja', icon: FileText, desc: 'Surat keterangan bekerja.' },
    {
      key: 'Surat Pengalaman',
      label: 'Surat Pengalaman',
      icon: IdCard,
      desc: 'Rincian pengalaman kerja.',
    },
    {
      key: 'Surat Keterangan',
      label: 'Surat Keterangan',
      icon: Stamp,
      desc: 'Aktif bekerja, domisili, dsb.',
    },
    { key: 'Lainnya', label: 'Lainnya', icon: FileQuestion, desc: 'Dokumen custom.' },
  ];

  /* ===== umum ===== */
  const [purpose, setPurpose] = useState('');
  const [needSig, setNeedSig] = useState<'Ya' | 'Tidak'>('Ya');
  const [delivery, setDelivery] = useState<'PDF' | 'Cetak'>('PDF');
  const [dueDate, setDueDate] = useState(today());
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  // slip gaji
  const [payrollMonth, setPayrollMonth] = useState('07');
  const [payrollYear, setPayrollYear] = useState('2025');
  const [payrollNotes, setPayrollNotes] = useState('');

  // sk kerja
  const [skAddressedTo, setSkAddressedTo] = useState('');
  const [skLanguage, setSkLanguage] = useState<'ID' | 'EN'>('ID');

  // surat pengalaman
  const [expPosition, setExpPosition] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [expLanguage, setExpLanguage] = useState<'ID' | 'EN'>('ID');

  // surat keterangan
  const [stType, setStType] = useState<'Aktif Bekerja' | 'Domisili' | 'Custom'>('Aktif Bekerja');
  const [stCustomTitle, setStCustomTitle] = useState('');
  const [stAddressedTo, setStAddressedTo] = useState('');
  const [stLanguage, setStLanguage] = useState<'ID' | 'EN'>('ID');

  // lainnya
  const [othTitle, setOthTitle] = useState('');

  /* ===== attachments handlers ===== */
  function addFiles(files: File[]) {
    const maxFiles = 5;
    const maxSize = 5 * 1024 * 1024;
    const current = [...attachments];

    for (const f of files) {
      if (current.length >= maxFiles) break;
      if (f.size > maxSize) {
        setErrors((e) => [...e, `File ${f.name} melebihi 5MB`]);
        continue;
      }
      const id = crypto.randomUUID();
      current.push({ id, name: f.name, size: f.size, type: f.type });
    }
    setAttachments(current);
  }
  function removeFile(id: string) {
    setAttachments((prev) => prev.filter((x) => x.id !== id));
  }

  /* ===== submit ===== */
  function validate(): string[] {
    const e: string[] = [];
    if (!purpose.trim()) e.push('Keperluan wajib diisi.');

    if (selectedDoc === 'Slip Gaji') {
      if (!payrollYear.match(/^\d{4}$/)) e.push('Tahun payroll tidak valid.');
    }

    if (selectedDoc === 'SK Kerja') {
      if (!skAddressedTo.trim()) e.push('Tujuan SK Kerja wajib diisi.');
    }

    if (selectedDoc === 'Surat Pengalaman') {
      if (!expPosition.trim()) e.push('Jabatan/posisi wajib diisi.');
      if (!expStart) e.push('Periode mulai wajib diisi.');
      if (!expEnd) e.push('Periode selesai wajib diisi.');
    }

    if (selectedDoc === 'Surat Keterangan') {
      if (stType === 'Custom' && !stCustomTitle.trim())
        e.push('Judul keterangan (custom) wajib diisi.');
    }

    if (selectedDoc === 'Lainnya') {
      if (!othTitle.trim()) e.push('Nama dokumen (lainnya) wajib diisi.');
    }

    return e;
  }

  function createRequest() {
    const e = validate();
    setErrors(e);
    if (e.length) return;

    const id = `REQ-${String(rows.length + 1).padStart(3, '0')}`;
    const base: Row = {
      id,
      docType: selectedDoc,
      purpose,
      needSignature: needSig,
      delivery,
      dueDate,
      createdAt: today(),
      status: 'pending',
      attachments,
    };

    if (selectedDoc === 'Slip Gaji') {
      base.payrollMonth = payrollMonth;
      base.payrollYear = payrollYear;
      base.payrollNotes = payrollNotes;
    }
    if (selectedDoc === 'SK Kerja') {
      base.addressedTo = skAddressedTo;
      base.language = skLanguage;
    }
    if (selectedDoc === 'Surat Pengalaman') {
      base.positionTitle = expPosition;
      base.periodStart = expStart;
      base.periodEnd = expEnd;
      base.language = expLanguage;
    }
    if (selectedDoc === 'Surat Keterangan') {
      base.statementType = stType;
      if (stType === 'Custom') base.customTitle = stCustomTitle;
      base.addressedTo = stAddressedTo;
      base.language = stLanguage;
    }
    if (selectedDoc === 'Lainnya') {
      base.customTitle = othTitle;
    }

    setRows((prev) => [base, ...prev]);

    // reset ringan agar UX nyaman
    setPurpose('');
    setAttachments([]);
  }

  /* ===== filter & search ===== */
  const [qStatus, setQStatus] = useState<'all' | RequestStatus>('all');
  const [qType, setQType] = useState<'all' | DocType>('all');
  const [qFrom, setQFrom] = useState('');
  const [qTo, setQTo] = useState('');
  const [qSearch, setQSearch] = useState('');

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (qStatus !== 'all' && r.status !== qStatus) return false;
      if (qType !== 'all' && r.docType !== qType) return false;
      if (qFrom && r.createdAt < qFrom) return false;
      if (qTo && r.createdAt > qTo) return false;
      if (
        qSearch &&
        !`${r.id} ${r.docType} ${r.purpose}`.toLowerCase().includes(qSearch.toLowerCase())
      )
        return false;
      return true;
    });
  }, [rows, qStatus, qType, qFrom, qTo, qSearch]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Permintaan Dokumen</h2>
          <p className="text-muted-foreground text-sm">
            Pilih jenis dokumen terlebih dahulu, lalu isi detail permintaan.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button onClick={createRequest}>
            <Plus className="mr-2 h-4 w-4" />
            Buat Permintaan
          </Button>
        </div>
      </div>

      {/* PILIH JENIS DOKUMEN */}
      <div className="rounded-lg border p-4">
        <div className="mb-3 text-base/5 font-semibold text-black">Pilih Jenis Dokumen</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {docOptions.map(({ key, label, icon: Icon, desc }) => {
            const active = selectedDoc === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedDoc(key)}
                className={`group flex items-center gap-3 rounded-lg border p-3 text-left transition ${active ? 'border-primary bg-primary/5 ring-primary/30 ring-2' : 'hover:bg-muted'}`}
              >
                <span
                  className={`grid size-9 place-items-center rounded-md ${active ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="font-medium">{label}</div>
                  <div className="text-muted-foreground text-xs">{desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* DETAIL PERMINTAAN */}
      <div className="rounded-lg border p-4">
        <div className="mb-3 text-base/5 font-semibold text-black">Detail Permintaan</div>

        {/* blok spesifik per dokumen */}
        {selectedDoc === 'Slip Gaji' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Bulan Payroll</div>
              <Select value={payrollMonth} onValueChange={setPayrollMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="Bulan" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {MONTHS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Tahun</div>
              <Input value={payrollYear} onChange={(e) => setPayrollYear(e.target.value)} />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Catatan (opsional)</div>
              <Input
                placeholder="Mis: sertakan tunjangan"
                value={payrollNotes}
                onChange={(e) => setPayrollNotes(e.target.value)}
              />
            </div>
          </div>
        )}

        {selectedDoc === 'SK Kerja' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
              <Input
                placeholder="Nama instansi / perusahaan"
                value={skAddressedTo}
                onChange={(e) => setSkAddressedTo(e.target.value)}
              />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
              <Select value={skLanguage} onValueChange={(v: 'ID' | 'EN') => setSkLanguage(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ID">Indonesia</SelectItem>
                  <SelectItem value="EN">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {selectedDoc === 'Surat Pengalaman' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Jabatan/Posisi</div>
              <Input
                placeholder="Contoh: Software Engineer"
                value={expPosition}
                onChange={(e) => setExpPosition(e.target.value)}
              />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Periode Mulai</div>
              <Input type="date" value={expStart} onChange={(e) => setExpStart(e.target.value)} />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Periode Selesai</div>
              <Input type="date" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
              <Select value={expLanguage} onValueChange={(v: 'ID' | 'EN') => setExpLanguage(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ID">Indonesia</SelectItem>
                  <SelectItem value="EN">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {selectedDoc === 'Surat Keterangan' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Jenis Keterangan</div>
              <Select
                value={stType}
                onValueChange={(v: 'Aktif Bekerja' | 'Domisili' | 'Custom') => setStType(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih jenis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Aktif Bekerja">Aktif Bekerja</SelectItem>
                  <SelectItem value="Domisili">Domisili</SelectItem>
                  <SelectItem value="Custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <div className="text-muted-foreground mb-1 text-xs">Judul (jika Custom)</div>
              <Input
                disabled={stType !== 'Custom'}
                placeholder="Contoh: Keterangan Tidak Menerima Tunjangan"
                value={stCustomTitle}
                onChange={(e) => setStCustomTitle(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
              <Input
                placeholder="Nama instansi / keperluan"
                value={stAddressedTo}
                onChange={(e) => setStAddressedTo(e.target.value)}
              />
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
              <Select value={stLanguage} onValueChange={(v: 'ID' | 'EN') => setStLanguage(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ID">Indonesia</SelectItem>
                  <SelectItem value="EN">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {selectedDoc === 'Lainnya' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Nama Dokumen</div>
              <Input
                placeholder="Contoh: Surat Rekomendasi"
                value={othTitle}
                onChange={(e) => setOthTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* umum (val) */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="text-muted-foreground mb-1 text-xs">Keperluan</div>
            <Textarea
              rows={3}
              placeholder="Contoh: Pengajuan KPR di Bank X"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Butuh Tanda Tangan</div>
            <Select value={needSig} onValueChange={(v: 'Ya' | 'Tidak') => setNeedSig(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Ya">Ya</SelectItem>
                <SelectItem value="Tidak">Tidak</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Delivery</div>
            <Select value={delivery} onValueChange={(v: 'PDF' | 'Cetak') => setDelivery(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PDF">PDF</SelectItem>
                <SelectItem value="Cetak">Cetak</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Target Selesai</div>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="sm:col-span-3">
            <AttachmentUploader items={attachments} onAdd={addFiles} onRemove={removeFile} />
          </div>
        </div>

        {/* error list */}
        {errors.length > 0 && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <ul className="list-disc pl-5">
              {errors.map((er, i) => (
                <li key={i}>{er}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-3">
          <Button onClick={createRequest}>
            <Plus className="mr-2 h-4 w-4" />
            Kirim Permintaan
          </Button>
        </div>
      </div>

      {/* FILTER */}
      <div className="rounded-lg border p-4">
        <div className="mb-3 text-base/5 font-semibold text-black">Filter</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Status</div>
            <Select value={qStatus} onValueChange={(v: any) => setQStatus(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="process">Proses</SelectItem>
                <SelectItem value="done">Selesai</SelectItem>
                <SelectItem value="rejected">Ditolak</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Jenis Dokumen</div>
            <Select value={qType} onValueChange={(v: any) => setQType(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                {(
                  [
                    'Slip Gaji',
                    'SK Kerja',
                    'Surat Pengalaman',
                    'Surat Keterangan',
                    'Lainnya',
                  ] as DocType[]
                ).map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Tanggal dari</div>
            <Input type="date" value={qFrom} onChange={(e) => setQFrom(e.target.value)} />
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Tanggal sampai</div>
            <Input type="date" value={qTo} onChange={(e) => setQTo(e.target.value)} />
          </div>
          <div>
            <div className="text-muted-foreground mb-1 text-xs">Cari</div>
            <Input
              placeholder="Cari nomor / keperluan"
              value={qSearch}
              onChange={(e) => setQSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* TABEL RIWAYAT */}
      <div className="overflow-hidden rounded-lg border">
        <div className="border-b p-4">
          <div className="text-sm font-medium">Riwayat Permintaan</div>
          <div className="text-muted-foreground text-xs">
            Status: Pending / Proses / Selesai / Ditolak
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40">
              <tr className="[&>th]:px-4 [&>th]:py-2">
                <th>No.</th>
                <th>Jenis</th>
                <th>Detail</th>
                <th>Delivery</th>
                <th>Target</th>
                <th>Tgl. Request</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground px-4 py-6 text-center">
                    Belum ada data sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="border-t [&>td]:px-4 [&>td]:py-2">
                    <td className="font-mono">{r.id}</td>
                    <td>{r.docType}</td>
                    <td className="max-w-[520px]">
                      <div className="truncate" title={r.purpose}>
                        {r.purpose}
                      </div>

                      {/* meta ringkas per tipe */}
                      {r.docType === 'Slip Gaji' && (
                        <div className="text-muted-foreground text-xs">
                          Periode: {r.payrollMonth}/{r.payrollYear}
                          {r.payrollNotes ? ` • ${r.payrollNotes}` : ''}
                        </div>
                      )}

                      {r.docType === 'SK Kerja' && (
                        <div className="text-muted-foreground text-xs">
                          Kepada: {r.addressedTo} • Bahasa: {r.language}
                        </div>
                      )}

                      {r.docType === 'Surat Pengalaman' && (
                        <div className="text-muted-foreground text-xs">
                          Posisi: {r.positionTitle} • {r.periodStart}–{r.periodEnd} • {r.language}
                        </div>
                      )}

                      {r.docType === 'Surat Keterangan' && (
                        <div className="text-muted-foreground text-xs">
                          {r.statementType}
                          {r.customTitle ? ` (${r.customTitle})` : ''} • Kepada: {r.addressedTo} •{' '}
                          {r.language}
                        </div>
                      )}

                      {r.attachments && r.attachments.length > 0 && (
                        <div className="text-muted-foreground mt-1 text-xs">
                          Lampiran: {r.attachments.length} file
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge size="small" variant="blue" className="rounded-lg">
                        {r.delivery}
                      </Badge>
                    </td>
                    <td>{r.dueDate}</td>
                    <td>{r.createdAt}</td>
                    <td>
                      <StatusBadge s={r.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
