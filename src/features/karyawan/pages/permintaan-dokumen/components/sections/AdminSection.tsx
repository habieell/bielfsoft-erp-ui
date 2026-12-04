// app/(auth)/hc/permintaan-dokumen/page.tsx
'use client';

import { useMemo, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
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
import { Download, Plus, Receipt, FileText, IdCard, Stamp, FileQuestion } from 'lucide-react';

/* ===== Types ===== */
type DocType = 'Slip Gaji' | 'SK Kerja' | 'Surat Pengalaman' | 'Surat Keterangan' | 'Lainnya';
type RequestStatus = 'draft' | 'pending' | 'process' | 'done' | 'rejected';
type Priority = 'low' | 'medium' | 'high';

type Row = {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterDept?: string;
  assigneeId?: string;
  assigneeName?: string;
  priority: Priority;
  slaDate: string;

  docType: DocType;
  purpose: string;
  needSignature: 'Ya' | 'Tidak';
  delivery: 'PDF' | 'Cetak';
  dueDate: string;
  createdAt: string;
  status: RequestStatus;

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

  logs?: { at: string; by: string; action: string; note?: string }[];
};

type EmployeeOpt = { id: string; name: string; dept?: string };
type HcUser = { id: string; name: string };

/* ===== Mock master ===== */
const EMPLOYEES: EmployeeOpt[] = [
  { id: 'U1', name: 'Rafi Akbar', dept: 'Sales' },
  { id: 'U2', name: 'Nadia Putri', dept: 'Finance' },
  { id: 'U3', name: 'Bima Santoso', dept: 'Engineering' },
  { id: 'U4', name: 'Salsa Rahma', dept: 'HR' },
];
const HC_USERS: HcUser[] = [
  { id: 'HC1', name: 'Intan (HC)' },
  { id: 'HC2', name: 'Damar (HC)' },
];

/* ===== Seed rows ===== */
const INIT: Row[] = [
  {
    id: 'REQ-1001',
    requesterId: 'U2',
    requesterName: 'Nadia Putri',
    requesterDept: 'Finance',
    assigneeId: 'HC1',
    assigneeName: 'Intan (HC)',
    priority: 'high',
    slaDate: '2025-09-06',
    docType: 'SK Kerja',
    purpose: 'Aplikasi Visa',
    needSignature: 'Ya',
    delivery: 'PDF',
    dueDate: '2025-09-05',
    createdAt: '2025-09-03',
    status: 'process',
    addressedTo: 'Embassy of Somewhere',
    language: 'EN',
    logs: [
      { at: '2025-09-03 09:12', by: 'Nadia', action: 'Create request' },
      {
        at: '2025-09-03 10:02',
        by: 'Intan (HC)',
        action: 'Assign to self',
      },
      { at: '2025-09-03 10:10', by: 'Intan (HC)', action: 'Approve' },
    ],
  },
  {
    id: 'REQ-1002',
    requesterId: 'U1',
    requesterName: 'Rafi Akbar',
    requesterDept: 'Sales',
    priority: 'medium',
    slaDate: '2025-09-10',
    docType: 'Slip Gaji',
    purpose: 'Pengajuan KPR',
    needSignature: 'Tidak',
    delivery: 'PDF',
    dueDate: '2025-09-09',
    createdAt: '2025-09-03',
    status: 'pending',
    payrollMonth: '08',
    payrollYear: '2025',
    logs: [{ at: '2025-09-03 08:35', by: 'Rafi', action: 'Create request' }],
  },
];

/* ===== Helpers ===== */
const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const today = () => new Date().toISOString().slice(0, 10);

const StatusBadge = ({ s }: { s: RequestStatus }) => {
  const map: Record<RequestStatus, any> = {
    draft: 'grey',
    pending: 'warning',
    process: 'blue',
    done: 'green',
    rejected: 'red',
  };
  const text: Record<RequestStatus, string> = {
    draft: 'Draft',
    pending: 'Pending',
    process: 'Proses',
    done: 'Selesai',
    rejected: 'Ditolak',
  };
  return (
    <Badge size="small" variant={map[s]} className="rounded-lg">
      {text[s]}
    </Badge>
  );
};

const PriorityBadge = ({ p }: { p: Priority }) => {
  const map = { low: 'grey', medium: 'orange', high: 'red' } as const;
  const text = { low: 'Low', medium: 'Medium', high: 'High' } as const;
  return (
    <Badge size="small" variant={map[p]} className="rounded-lg">
      {text[p]}
    </Badge>
  );
};

/* ===== Page ===== */
export default function Page() {
  const [rows, setRows] = useState<Row[]>(INIT);
  const router = useRouter();
  const pathname = usePathname();

  // form state (HC create)
  const [docType, setDocType] = useState<DocType>('SK Kerja');
  const [requester, setRequester] = useState<EmployeeOpt | null>(EMPLOYEES[1]);
  const [assigneeId, setAssigneeId] = useState<string | undefined>(HC_USERS[0].id);
  const [priority, setPriority] = useState<Priority>('medium');
  const [slaDate, setSlaDate] = useState<string>(today());
  const [purpose, setPurpose] = useState('');
  const [needSig, setNeedSig] = useState<'Ya' | 'Tidak'>('Ya');
  const [delivery, setDelivery] = useState<'PDF' | 'Cetak'>('PDF');
  const [dueDate, setDueDate] = useState<string>(today());

  // meta
  const [payrollMonth, setPayrollMonth] = useState('08');
  const [payrollYear, setPayrollYear] = useState('2025');
  const [addrTo, setAddrTo] = useState('');
  const [lang, setLang] = useState<'ID' | 'EN'>('ID');
  const [expPos, setExpPos] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [stType, setStType] = useState<'Aktif Bekerja' | 'Domisili' | 'Custom'>('Aktif Bekerja');
  const [stTitle, setStTitle] = useState('');

  const docOptions = [
    {
      key: 'Slip Gaji',
      icon: Receipt,
      desc: 'Pilih bulan & tahun payroll.',
    },
    { key: 'SK Kerja', icon: FileText, desc: 'Surat keterangan bekerja.' },
    {
      key: 'Surat Pengalaman',
      icon: IdCard,
      desc: 'Rincian pengalaman kerja.',
    },
    {
      key: 'Surat Keterangan',
      icon: Stamp,
      desc: 'Aktif kerja, domisili, dsb.',
    },
    { key: 'Lainnya', icon: FileQuestion, desc: 'Custom.' },
  ] as const;

  function createRequest() {
    if (!requester) return;
    const id = `REQ-${rows.length + 1001}`;
    const ass = HC_USERS.find((h) => h.id === assigneeId);
    const base: Row = {
      id,
      requesterId: requester.id,
      requesterName: requester.name,
      requesterDept: requester.dept,
      assigneeId: ass?.id,
      assigneeName: ass?.name,
      priority,
      slaDate,
      docType,
      purpose,
      needSignature: needSig,
      delivery,
      dueDate,
      createdAt: today(),
      status: 'pending',
      logs: [
        {
          at: `${today()} 09:00`,
          by: requester.name,
          action: 'Create request',
        },
      ],
    };

    if (docType === 'Slip Gaji') {
      base.payrollMonth = payrollMonth;
      base.payrollYear = payrollYear;
    }
    if (docType === 'SK Kerja') {
      base.addressedTo = addrTo;
      base.language = lang;
    }
    if (docType === 'Surat Pengalaman') {
      base.positionTitle = expPos;
      base.periodStart = expStart;
      base.periodEnd = expEnd;
      base.language = lang;
    }
    if (docType === 'Surat Keterangan') {
      base.statementType = stType;
      if (stType === 'Custom') base.customTitle = stTitle;
      base.addressedTo = addrTo;
      base.language = lang;
    }

    setRows((prev) => [base, ...prev]);
    setPurpose('');
  }

  /* ===== Filters ===== */
  const [fStatus, setFStatus] = useState<'all' | RequestStatus>('all');
  const [fPriority, setFPriority] = useState<'all' | Priority>('all');
  const [fAssignee, setFAssignee] = useState<'all' | string>('all');
  const [fRequester, setFRequester] = useState<'all' | string>('all');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (fStatus !== 'all' && r.status !== fStatus) return false;
      if (fPriority !== 'all' && r.priority !== fPriority) return false;
      if (fAssignee !== 'all' && r.assigneeId !== fAssignee) return false;
      if (fRequester !== 'all' && r.requesterId !== fRequester) return false;
      if (q) {
        const bag = `${r.id} ${r.requesterName} ${r.docType} ${r.purpose}`.toLowerCase();
        if (!bag.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [rows, fStatus, fPriority, fAssignee, fRequester, q]);

  /* ===== Row actions ===== */
  const pushLog = (r: Row, by: string, action: string, note?: string) => ({
    ...r,
    logs: [
      {
        at: new Date().toISOString().slice(0, 16).replace('T', ' '),
        by,
        action,
        note,
      },
      ...(r.logs ?? []),
    ],
  });

  function setStatus(id: string, status: RequestStatus, by = 'HR') {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? pushLog({ ...r, status }, by, `Set ${status}`) : r))
    );
  }
  function assignTo(id: string, hcId: string) {
    const a = HC_USERS.find((h) => h.id === hcId);
    if (!a) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? pushLog({ ...r, assigneeId: a.id, assigneeName: a.name }, a.name, 'Assign')
          : r
      )
    );
  }

  /* ===== Helper: simpan data ke global + session saat klik detail ===== */
  function goDetail(row: Row) {
    if (typeof window !== 'undefined') {
      (window as any).__HC_DOCS__ = rows;
      try {
        sessionStorage.setItem('HC_DOCS', JSON.stringify(rows));
        sessionStorage.setItem(`HC_DOC_${row.id}`, JSON.stringify(row));
      } catch {
        /* ignore */
      }
    }

    // 🔧 Navigasi dinamis berdasarkan route sekarang
    router.push(`${pathname}/${row.id}`);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Permintaan Dokumen (HC)</h2>
          <p className="text-muted-foreground text-sm">
            Kelola seluruh request karyawan, lengkap dengan assign, SLA, dan approval.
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

      {/* Creator */}
      <div className="rounded-lg border p-4">
        <div className="mb-3 text-base/5 font-semibold text-black">Buat Permintaan Baru</div>
        <div className="grid gap-3 lg:grid-cols-12">
          {/* kiri */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
            <div>
              <div className="text-muted-foreground mb-1 text-xs">Pemohon (karyawan)</div>
              <Select
                value={requester?.id}
                onValueChange={(v) => setRequester(EMPLOYEES.find((e) => e.id === v) ?? null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih karyawan" />
                </SelectTrigger>
                <SelectContent>
                  {EMPLOYEES.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name} · {e.dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="text-muted-foreground mb-1 text-xs">Assignee (PIC HC)</div>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih PIC" />
                </SelectTrigger>
                <SelectContent>
                  {HC_USERS.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="text-muted-foreground mb-1 text-xs">Prioritas</div>
              <Select value={priority} onValueChange={(v: Priority) => setPriority(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Prioritas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="text-muted-foreground mb-1 text-xs">SLA Target</div>
              <Input type="date" value={slaDate} onChange={(e) => setSlaDate(e.target.value)} />
            </div>

            <div className="sm:col-span-2">
              <div className="text-muted-foreground mb-1 text-xs">Jenis Dokumen</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {docOptions.map(({ key, icon: Icon, desc }) => {
                  const active = docType === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setDocType(key as DocType)}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left ${active ? 'border-primary bg-primary/5 ring-primary/30 ring-2' : 'hover:bg-muted'}`}
                    >
                      <span
                        className={`grid size-9 place-items-center rounded-md ${active ? 'bg-primary text-white' : 'bg-muted'}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-medium">{key}</div>
                        <div className="text-muted-foreground text-xs">{desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* kanan */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
            <div className="sm:col-span-2">
              <div className="text-muted-foreground mb-1 text-xs">Keperluan</div>
              <Textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Pengajuan KPR / Visa / keperluan bank"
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

            {/* meta per jenis */}
            {docType === 'Slip Gaji' && (
              <>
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
              </>
            )}

            {docType === 'SK Kerja' && (
              <>
                <div className="sm:col-span-2">
                  <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
                  <Input
                    value={addrTo}
                    onChange={(e) => setAddrTo(e.target.value)}
                    placeholder="Nama instansi"
                  />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
                  <Select value={lang} onValueChange={(v: 'ID' | 'EN') => setLang(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Bahasa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ID">Indonesia</SelectItem>
                      <SelectItem value="EN">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {docType === 'Surat Pengalaman' && (
              <>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Posisi/Jabatan</div>
                  <Input
                    value={expPos}
                    onChange={(e) => setExpPos(e.target.value)}
                    placeholder="Contoh: Software Engineer"
                  />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Periode Mulai</div>
                  <Input
                    type="date"
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                  />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Periode Selesai</div>
                  <Input type="date" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
                  <Select value={lang} onValueChange={(v: 'ID' | 'EN') => setLang(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Bahasa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ID">Indonesia</SelectItem>
                      <SelectItem value="EN">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {docType === 'Surat Keterangan' && (
              <>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Jenis</div>
                  <Select value={stType} onValueChange={(v: any) => setStType(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Jenis" />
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
                    value={stTitle}
                    onChange={(e) => setStTitle(e.target.value)}
                    placeholder="Contoh: Tidak menerima tunjangan"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="text-muted-foreground mb-1 text-xs">Ditujukan kepada</div>
                  <Input
                    value={addrTo}
                    onChange={(e) => setAddrTo(e.target.value)}
                    placeholder="Nama instansi/keperluan"
                  />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Bahasa</div>
                  <Select value={lang} onValueChange={(v: 'ID' | 'EN') => setLang(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Bahasa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ID">Indonesia</SelectItem>
                      <SelectItem value="EN">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-lg border p-4">
        <div className="mb-2 text-sm font-semibold">Filter</div>
        <div className="grid gap-2 md:grid-cols-6">
          <Input
            placeholder="Cari nomor / pemohon / tujuan…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="md:col-span-2"
          />
          <Select value={fStatus} onValueChange={(v: any) => setFStatus(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="process">Proses</SelectItem>
              <SelectItem value="done">Selesai</SelectItem>
              <SelectItem value="rejected">Ditolak</SelectItem>
            </SelectContent>
          </Select>
          <Select value={fPriority} onValueChange={(v: any) => setFPriority(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Prioritas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
          <Select value={fAssignee} onValueChange={(v: any) => setFAssignee(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Assignee" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              {HC_USERS.map((h) => (
                <SelectItem key={h.id} value={h.id}>
                  {h.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={fRequester} onValueChange={(v: any) => setFRequester(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Pemohon" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              {EMPLOYEES.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border">
        <div className="border-b p-4">
          <div className="text-sm font-medium">Daftar Permintaan</div>
          <div className="text-muted-foreground text-xs">
            Aksi cepat: Approve, Assign, Selesai, Tolak.
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40">
              <tr className="[&>th]:px-4 [&>th]:py-2">
                <th>No.</th>
                <th>Pemohon</th>
                <th>Jenis & Keperluan</th>
                <th>Assignee</th>
                <th>Prioritas</th>
                <th>SLA</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-muted-foreground px-4 py-6 text-center">
                    Tidak ada data.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/40 border-t">
                    <td className="px-4 py-2 font-mono">{r.id}</td>
                    <td className="px-4 py-2">
                      <div className="font-medium">{r.requesterName}</div>
                      <div className="text-muted-foreground text-xs">{r.requesterDept}</div>
                    </td>
                    <td className="max-w-[520px] px-4 py-2">
                      <div className="font-medium">{r.docType}</div>
                      <div className="text-muted-foreground truncate text-xs" title={r.purpose}>
                        {r.purpose}
                      </div>
                    </td>
                    <td className="px-4 py-2">{r.assigneeName ?? '-'}</td>
                    <td className="px-4 py-2">
                      <PriorityBadge p={r.priority} />
                    </td>
                    <td className="px-4 py-2">{r.slaDate}</td>
                    <td className="px-4 py-2">
                      <StatusBadge s={r.status} />
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-2">
                        <Button size="small" variant="outline" onClick={() => goDetail(r)}>
                          Detail
                        </Button>
                        {r.status === 'pending' && (
                          <Button size="small" onClick={() => setStatus(r.id, 'process', 'HR')}>
                            Approve
                          </Button>
                        )}
                        {r.status !== 'done' && r.status !== 'rejected' && (
                          <Select onValueChange={(v) => assignTo(r.id, v)}>
                            <SelectTrigger className="h-8 w-[120px]">
                              <SelectValue placeholder="Assign" />
                            </SelectTrigger>
                            <SelectContent>
                              {HC_USERS.map((h) => (
                                <SelectItem key={h.id} value={h.id}>
                                  {h.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        {r.status === 'process' && (
                          <Button
                            size="small"
                            variant="success"
                            onClick={() => setStatus(r.id, 'done', 'HR')}
                          >
                            Selesai
                          </Button>
                        )}
                        {r.status !== 'done' && (
                          <Button
                            size="small"
                            variant="destructive"
                            onClick={() => setStatus(r.id, 'rejected', 'HR')}
                          >
                            Tolak
                          </Button>
                        )}
                      </div>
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
