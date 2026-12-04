// src/components/print-out/attendance/leave/LeavePdfFinal.tsx

import React, { useMemo } from 'react';
import Layout from '../../layout/Layout';
import { IUser } from '@/types/employee';
import { ILeave } from '@/types/attendance';
import { View, Text, StyleSheet, Image } from '@react-pdf/renderer';
import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, calculateDays } from '@/utils/datetime';

interface LeavePdfFinalProps {
  user: IUser;
  leave: ILeave;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function buildApproverName(a: any): string {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee || a;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  const full = `${fn} ${ln}`.trim();
  return full || ap?.full_name || ap?.name || ap?.nip || '......................................';
}

/* ================= Periode Helpers (selang-seling dates) ================= */

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** normalize ISO / datetime to YYYY-MM-DD */
function toYMD(iso?: string | null): string | null {
  if (!iso) return null;
  const s = String(iso).trim();
  if (!s) return null;

  // fast path: starts with YYYY-MM-DD
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;

  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function expandRangeYMD(startIso: string, endIso: string): string[] {
  const s = toYMD(startIso);
  const e = toYMD(endIso);
  if (!s || !e) return [];

  const [sy, sm, sd] = s.split('-').map(Number);
  const [ey, em, ed] = e.split('-').map(Number);

  const a = new Date(sy, sm - 1, sd);
  const b = new Date(ey, em - 1, ed);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return [];
  if (a.getTime() > b.getTime()) return [];

  const out: string[] = [];
  const cur = new Date(a);
  while (cur.getTime() <= b.getTime()) {
    out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** ambil daftar tanggal cuti (selang-seling) dari berbagai kemungkinan field BE */
function extractLeaveDates(leave: any): string[] {
  if (!leave) return [];

  const rawArr =
    (Array.isArray(leave?.leave_dates) && leave.leave_dates) ||
    (Array.isArray(leave?.leaveDates) && leave.leaveDates) ||
    (Array.isArray(leave?.selected_dates) && leave.selected_dates) ||
    (Array.isArray(leave?.selectedDates) && leave.selectedDates) ||
    (Array.isArray(leave?.dates) && leave.dates) ||
    (Array.isArray(leave?.date_list) && leave.date_list) ||
    (Array.isArray(leave?.dateList) && leave.dateList) ||
    (Array.isArray(leave?.detail_dates) && leave.detail_dates) ||
    (Array.isArray(leave?.detailDates) && leave.detailDates) ||
    (Array.isArray(leave?.leave_date_details) && leave.leave_date_details) ||
    (Array.isArray(leave?.leaveDateDetails) && leave.leaveDateDetails) ||
    [];

  const out: string[] = [];

  for (const item of rawArr) {
    if (typeof item === 'string') {
      const ymd = toYMD(item);
      if (ymd) out.push(ymd);
      continue;
    }

    if (item && typeof item === 'object') {
      const dStr =
        item.date ??
        item.leave_date ??
        item.leaveDate ??
        item.value ??
        item.day ??
        item.selected ??
        null;

      if (typeof dStr === 'string') {
        const ymd = toYMD(dStr);
        if (ymd) out.push(ymd);
        continue;
      }

      const rs = item.start_date ?? item.startDate ?? null;
      const re = item.end_date ?? item.endDate ?? null;
      if (typeof rs === 'string' && typeof re === 'string') {
        out.push(...expandRangeYMD(rs, re));
      }
    }
  }

  return Array.from(new Set(out)).sort();
}

function formatDatesCompactID(dates: string[]): string {
  if (!dates.length) return '—';

  // group by YYYY-MM
  const groups = new Map<string, { year: number; month: number; days: number[] }>();

  for (const ymd of dates) {
    const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) continue;

    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);

    const key = `${year}-${pad2(month)}`;
    const g = groups.get(key) ?? { year, month, days: [] };
    g.days.push(day);
    groups.set(key, g);
  }

  const parts = Array.from(groups.values())
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month))
    .map((g) => {
      const monthName = ID_MONTHS[g.month - 1] ?? '—';
      const dayList = Array.from(new Set(g.days))
        .sort((x, y) => x - y)
        .map(String)
        .join(', ');
      return `${dayList} ${monthName} ${g.year}`;
    });

  return parts.join(' • ');
}

function buildPeriodeCuti(leave: ILeave): string {
  const dates = extractLeaveDates(leave);
  if (dates.length) {
    const list = formatDatesCompactID(dates);
    return `${list} (${dates.length} hari)`;
  }

  const start = leave.start_date;
  const end = leave.end_date || leave.start_date;

  const days = calculateDays(start, end);
  const startLong = start ? formatDateLong(start) : '—';
  const endLong = end ? formatDateLong(end) : '—';

  const range = startLong === endLong ? startLong : `${startLong} s/d ${endLong}`;
  return `${range}${days ? ` (${days} hari)` : ''}`;
}

export default function LeavePdfFinal({ user, leave }: LeavePdfFinalProps) {
  /* ================= QR URL ================= */

  const leaveVerifyUrl = buildRequestVerifyUrl('leave', leave.id);
  const leaveQr = leaveVerifyUrl ? buildQrImageUrl(leaveVerifyUrl) : null;

  const mainApproval = useMemo(() => {
    const approvalPriority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return approvalPriority
      .map((level) =>
        leave.approvals?.find(
          (a) =>
            upper(a?.approver_level) === level && ['APPROVE', 'APPROVED'].includes(upper(a?.status))
        )
      )
      .find(Boolean);
  }, [leave.approvals]);

  const mainVerifyUrl = mainApproval ? buildApprovalVerifyUrl('leave', mainApproval.id) : null;

  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //=======================================================================================
  const hrApproval = useMemo(
    () =>
      leave.approvals?.find(
        (a) =>
          upper(a?.approver_level) === 'HR' && ['APPROVE', 'APPROVED'].includes(upper(a?.status))
      ),
    [leave.approvals]
  );
  const hrVerifyUrl = hrApproval ? buildApprovalVerifyUrl('leave', hrApproval.id) : null;
  const hrQr = hrVerifyUrl ? buildQrImageUrl(hrVerifyUrl) : null;

  // ✅ FIX: periode cuti dukung tanggal selang-seling
  const periodeCuti = useMemo(() => buildPeriodeCuti(leave), [leave]);

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>FORMULIR PERMOHONAN CUTI KARYAWAN</Text>

      {/* ===== Identity ===== */}
      <View style={styles.section}>
        <Field label="Nama Karyawan" value={`${user.first_name} ${user.last_name}`.trim()} />
        <Field label="Divisi" value={user.department?.name || '—'} />
        <Field label="Jabatan" value={user.position?.name || '—'} />
        <Field label="Business Units" value={user.company?.name || '—'} />
        <Field label="Jenis Cuti" value={leave.type?.name || 'Cuti'} />
        <Field label="Periode Cuti" value={periodeCuti} />
      </View>

      {/* ===== Reason ===== */}
      <View style={styles.section} wrap={false}>
        <Text style={styles.label}>Keterangan / Alasan</Text>
        <View style={styles.reasonBox}>
          <Text style={styles.reasonText}>{leave.note?.trim() || 'tidak ada catatan'}</Text>
        </View>
      </View>

      {/* ===== Statement ===== */}
      <Text style={styles.statement}>
        Demikian formulir permohonan cuti ini saya ajukan dengan sebenarnya. Apabila di kemudian
        hari terdapat ketidaksesuaian, saya bersedia menerima konsekuensi sesuai peraturan
        perusahaan yang berlaku.
      </Text>

      {/* ===== Date ===== */}
      <Text style={styles.date}>
        {user.office?.name ?? 'Jakarta'}, {formatDateLong(leave.created_at)}
      </Text>

      {/* ===== Signatures ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox
          title="Karyawan"
          name={`${user.first_name} ${user.last_name}`.trim()}
          qr={leaveQr}
        />
        <SignatureBox
          title="Atasan Langsung"
          name={
            mainApproval
              ? buildApproverName(mainApproval)
              : '......................................'
          }
          muted={!mainApproval}
          qr={mainQr}
        />

        <SignatureBox
          title="Human Capital"
          name={
            hrApproval
              ? `${hrApproval.approver?.first_name ?? ''} ${hrApproval.approver?.last_name ?? ''}`.trim()
              : '..............................'
          }
          muted={!hrApproval}
          qr={hrQr}
        />
      </View>
    </Layout>
  );
}

/* ================= Components ================= */

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldColon}>:</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

function SignatureBox({
  title,
  name,
  muted,
  qr,
}: {
  title: string;
  name: string;
  muted?: boolean;
  qr?: string | null;
}) {
  return (
    <View style={styles.signatureBox}>
      <View style={styles.signatureCard}>
        <View style={styles.signaturePlaceholder}>
          {qr ? (
            <Image src={qr} style={styles.qrImg} />
          ) : (
            <Text style={styles.placeholderText}>Menunggu{'\n'}persetujuan</Text>
          )}
        </View>

        <View style={styles.signatureLine} />

        <Text style={[styles.signatureName, muted ? styles.muted : styles.empty]}>{name}</Text>
        <Text style={styles.signatureRole}>{title}</Text>
      </View>
    </View>
  );
}

/* ================= Styles ================= */

const styles = StyleSheet.create({
  title: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginVertical: 10,
    textDecoration: 'underline',
  },

  section: {
    marginBottom: 10,
  },

  fieldRow: {
    flexDirection: 'row',
    marginBottom: 5,
    fontSize: 9.5,
  },

  fieldLabel: {
    width: 110,
  },

  fieldColon: {
    width: 10,
    textAlign: 'center',
  },

  fieldValue: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    paddingBottom: 2,
  },

  label: {
    fontSize: 9.5,
    marginBottom: 4,
  },

  reasonBox: {
    minHeight: 60,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 8,
    padding: 6,
  },
  reasonText: {
    fontSize: 9.5,
    lineHeight: 1.35,
  },
  statement: {
    fontSize: 8.8,
    marginTop: 6,
    marginBottom: 10,
    lineHeight: 1.35,
  },

  date: {
    fontSize: 9.5,
    marginBottom: 12,
  },

  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },

  signatureBox: {
    width: '30%',
    alignItems: 'center',
  },

  signatureCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#142333',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },

  signaturePlaceholder: {
    width: 72,
    height: 72,
    borderWidth: 0.8,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },

  qrImg: {
    width: 60,
    height: 60,
  },

  placeholderText: {
    fontSize: 8,
    color: '#bbb',
    textAlign: 'center',
    lineHeight: 1.4,
  },

  signatureLine: {
    width: '90%',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    borderStyle: 'dotted',
    marginVertical: 6,
  },

  signatureName: {
    fontSize: 9,
    marginTop: 4,
    marginBottom: 2,
  },

  signatureRole: {
    fontSize: 8,
    color: '#777',
  },

  muted: {
    color: '#aaa',
    fontStyle: 'italic',
  },

  empty: {},
});
