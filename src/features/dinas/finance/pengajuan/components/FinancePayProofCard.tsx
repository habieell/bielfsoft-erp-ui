// ui-hris/src/features/dinas/finance/pengajuan/components/FinancePayProofCard.tsx
'use client';

import { toast } from 'sonner';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

/* ===================== Types ===================== */

export type PayTo = 'EMPLOYEE' | 'COMPANY';

export type TripMemberLite = {
  id: string; // ✅ request_members.id (INI yang harus dikirim ke BE)
  role?: string; // PIC / MEMBER / etc
  user?: {
    id?: string; // users.id (display only)
    nip?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email?: string;
  };
};

type Props = {
  visible?: boolean;

  payTo: PayTo;
  payToMemberId?: string;

  uploadingProof?: boolean;
  paymentProofFile: File | null;

  // ✅ members dari trip
  members?: TripMemberLite[];

  onChangePayTo: (v: PayTo) => void;
  onChangePayToMemberId: (v: string) => void;

  onChangeFile: (file: File | null) => void;
  onRemoveFile: () => void;
  onReadyClick?: () => void;
};

/* ===================== Helpers ===================== */

const safe = (v: any) => String(v ?? '').trim();

function fullNameOfMember(m?: TripMemberLite) {
  const u = m?.user;
  const fn = safe(u?.first_name);
  const ln = safe(u?.last_name);
  const joined = `${fn} ${ln}`.trim();
  return safe(u?.full_name) || joined || safe(u?.email) || '-';
}

function labelOfMember(m: TripMemberLite) {
  const name = fullNameOfMember(m);
  const nip = safe(m?.user?.nip);
  const role = safe(m?.role);
  const nipPart = nip ? ` (${nip})` : '';
  const rolePart = role ? ` • ${role}` : '';
  return `${name}${nipPart}${rolePart}`.trim();
}

function sortMembers(members: TripMemberLite[]) {
  // PIC dulu, lalu lainnya
  return [...members].sort((a, b) => {
    const ra = safe(a.role).toUpperCase();
    const rb = safe(b.role).toUpperCase();
    if (ra === rb) return 0;
    if (ra === 'PIC') return -1;
    if (rb === 'PIC') return 1;
    return ra.localeCompare(rb);
  });
}

/* ===================== Component ===================== */

export default function FinancePayProofCard({
  visible = true,
  payTo,
  payToMemberId,
  uploadingProof = false,
  paymentProofFile,
  members = [],

  onChangePayTo,
  onChangePayToMemberId,
  onChangeFile,
  onRemoveFile,
  onReadyClick,
}: Props) {
  const isEmployee = payTo === 'EMPLOYEE';

  if (!visible) return null;

  const memberOptions = sortMembers((Array.isArray(members) ? members : []).filter((m) => !!m?.id));

  return (
    <Card className="border-slate-200 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Pembayaran</div>
        <div className="text-xs text-slate-600">
          {paymentProofFile ? paymentProofFile.name : 'Bukti belum ada'}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {/* PAY TO */}
        <div>
          <div className="mb-1 text-xs text-slate-600">Pay To</div>
          <Select
            value={payTo}
            onValueChange={(v) => {
              onChangePayTo(v as PayTo);
              onChangePayToMemberId('');
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EMPLOYEE">EMPLOYEE</SelectItem>
              <SelectItem value="COMPANY">COMPANY</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* PAY TO MEMBER */}
        {isEmployee && (
          <div>
            <div className="mb-1 text-xs text-slate-600">Pay To Member</div>

            <Select
              value={safe(payToMemberId)}
              onValueChange={(v) => onChangePayToMemberId(v)}
              disabled={uploadingProof}
            >
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Pilih anggota (PIC/MEMBER)" />
              </SelectTrigger>
              <SelectContent>
                {memberOptions.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-slate-500">Tidak ada anggota dinas.</div>
                ) : (
                  memberOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {labelOfMember(m)}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>

            {safe(payToMemberId) && (
              <div className="mt-1 text-xs text-slate-600">
                Terpilih: <span className="font-medium">{safe(payToMemberId)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FILE */}
      <div className="mt-4">
        <div className="mb-1 text-xs text-slate-600">Bukti Pembayaran</div>
        <Input
          type="file"
          disabled={uploadingProof}
          onChange={(e) => onChangeFile(e.target.files?.[0] ?? null)}
        />

        <div className="mt-2 flex gap-2">
          <Button
            variant="outline-black"
            disabled={!paymentProofFile}
            onClick={() => {
              onRemoveFile();
              toast.message('Bukti dihapus');
            }}
          >
            Hapus Bukti
          </Button>

          <Button variant="black" disabled={!paymentProofFile} onClick={onReadyClick}>
            Bukti Siap
          </Button>
        </div>
      </div>
    </Card>
  );
}
