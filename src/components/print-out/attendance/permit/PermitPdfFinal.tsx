import React, { useMemo } from 'react';
import Layout from '../../layout/Layout';
import { View, Text, StyleSheet, Image } from '@react-pdf/renderer';
import type { IPermit } from '@/types/attendance';

import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, formatToTimeString } from '@/utils/datetime';

interface PermitPdfDraftProps {
  permit: IPermit;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function norm(v: any) {
  return String(v ?? '')
    .toUpperCase()
    .trim();
}

export default function PermitPdfFinal({ permit }: PermitPdfDraftProps) {
  /* ================= QR URL ================= */

  const permitVerifyUrl = buildRequestVerifyUrl('permit', permit.id);
  const permitQr = permitVerifyUrl ? buildQrImageUrl(permitVerifyUrl) : null;

  const mainApproval = useMemo(() => {
    const priority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return priority
      .map((level) => permit.approvals?.find((a) => upper(a?.approver_level) === level))
      .find(Boolean);
  }, [permit.approvals]);
  const approvedMainApproval = useMemo(() => {
    return mainApproval && ['APPROVE', 'APPROVED'].includes(upper(mainApproval.status))
      ? mainApproval
      : null;
  }, [mainApproval]);

  const mainVerifyUrl = approvedMainApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedMainApproval.id)
    : null;

  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //============================================================================
  const hrApproval = useMemo(
    () => permit.approvals?.find((a) => upper(a?.approver_level) === 'HR'),
    [permit.approvals]
  );
  const approvedHrApproval = useMemo(() => {
    return hrApproval && ['APPROVE', 'APPROVED'].includes(upper(hrApproval.status))
      ? hrApproval
      : null;
  }, [hrApproval]);
  const hrVerifyUrl = approvedHrApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedHrApproval.id)
    : null;
  const hrQr = hrVerifyUrl ? buildQrImageUrl(hrVerifyUrl) : null;

  /* ================= FIX JENIS IZIN (CHECK) =================
   * DB request_types (PERMIT) lu:
   * - ABSENT_LEAVE
   * - LATE_ARRIVAL
   * - EARLY_LEAVE
   * - LEAVE_DURING_WORK_HOURS
   *
   * Tapi code lama lu masih PERSONAL_LEAVE.
   * Jadi kita normalize + alias PERSONAL_LEAVE -> ABSENT_LEAVE
   */

  const rawCode = norm(
    // prioritas: type_info.code (paling umum)
    (permit as any)?.type_info?.code ??
      // fallback lain kalau response beda shape
      (permit as any)?.type_code ??
      (permit as any)?.type ??
      (permit as any)?.request_type?.code ??
      (permit as any)?.request_type_code
  );

  const normalizedCode = rawCode === 'PERSONAL_LEAVE' ? 'ABSENT_LEAVE' : rawCode;

  const PERMIT_CHECK_MAP = {
    // ABSENT
    ABSENT_LEAVE: 'ABSENT_LEAVE',
    PERSONAL_LEAVE: 'ABSENT_LEAVE', // alias legacy

    // TIME-BASED
    LATE_ARRIVAL: 'LATE_ARRIVAL',
    EARLY_LEAVE: 'EARLY_LEAVE',
    LEAVE_DURING_WORK_HOURS: 'LEAVE_DURING_WORK_HOURS',
  } as const;

  type PermitCheckType = (typeof PERMIT_CHECK_MAP)[keyof typeof PERMIT_CHECK_MAP];

  const activeCheck: PermitCheckType | null =
    PERMIT_CHECK_MAP[normalizedCode as keyof typeof PERMIT_CHECK_MAP] ?? null;

  const DOTS = '......................';
  //=================================================================================
  const permitTypeName = permit?.type_info?.name ?? '';
  const isOtherType = !activeCheck && permitTypeName;

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>FORMULIR PERMOHONAN IZIN KARYAWAN</Text>

      {/* ===== Identity ===== */}
      <View style={styles.section}>
        <Field
          label="Nama"
          value={`${permit.requester.first_name} ${permit.requester.last_name ?? ''}`.trim()}
        />
        <Field label="Divisi" value={permit.requester.department?.name || '—'} />
        <Field label="Jabatan" value={permit.requester.position?.name || '—'} />
        <Field label="Business Units" value={permit.requester.company?.name || '—'} />
      </View>

      {/* ===== Keterangan Izin ===== */}
      <View style={styles.section}>
        <View style={styles.fieldRow}>
          <Text style={styles.fieldLabel}>Keterangan Izin</Text>
          <Text style={styles.fieldColon}>:</Text>
          <View style={{ flex: 1 }} />
        </View>

        <View style={styles.checkboxGroup}>
          <CheckboxRow
            label="Tidak masuk kerja"
            checked={activeCheck === 'ABSENT_LEAVE'}
            trailing={DOTS}
          />

          <CheckboxRow
            label="Datang terlambat, pukul"
            checked={activeCheck === 'LATE_ARRIVAL'}
            trailing={
              activeCheck === 'LATE_ARRIVAL'
                ? formatToTimeString((permit as any).start_time) || DOTS
                : DOTS
            }
          />

          <CheckboxRow
            label="Pulang awal, pukul"
            checked={activeCheck === 'EARLY_LEAVE'}
            trailing={
              activeCheck === 'EARLY_LEAVE'
                ? formatToTimeString((permit as any).end_time) || DOTS
                : DOTS
            }
          />

          <CheckboxRow
            label="Meninggalkan jam kerja, dari"
            checked={activeCheck === 'LEAVE_DURING_WORK_HOURS'}
            trailing={
              activeCheck === 'LEAVE_DURING_WORK_HOURS'
                ? `${formatToTimeString((permit as any).start_time) || DOTS} s/d ${
                    formatToTimeString((permit as any).end_time) || DOTS
                  }`
                : `${DOTS} s/d ${DOTS}`
            }
          />
          {isOtherType && <CheckboxRow label="" checked trailing={permitTypeName} />}
        </View>
      </View>

      {/* ===== Tanggal Izin ===== */}
      <View style={styles.section}>
        <Field label="Tanggal izin" value={formatDateLong((permit as any).start_date)} />
      </View>

      {/* ===== Reason ===== */}
      <View style={styles.section} wrap={false}>
        <Text style={styles.label}>Keterangan / Alasan</Text>
        <View style={styles.reasonBox}>
          <Text style={styles.reasonText}>
            {(permit as any).note?.trim() || 'tidak ada catatan'}
          </Text>
        </View>
      </View>

      {/* ===== Statement ===== */}
      <Text style={styles.statement}>
        Demikian formulir permohonan izin ini saya ajukan dan saya setuju serta menerima konsekuensi
        terhadap peraturan perusahaan yang berlaku.
      </Text>

      {/* ===== Date ===== */}
      <Text style={styles.date}>
        {permit.requester.company?.name ?? 'Jakarta'}, {formatDateLong((permit as any).created_at)}
      </Text>

      {/* ===== Signatures + QR ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox
          title="Karyawan"
          name={`${permit.requester.first_name} ${permit.requester.last_name ?? ''}`.trim()}
          qr={permitQr}
        />
        <SignatureBox
          title="Atasan Langsung"
          name={
            mainApproval
              ? `${mainApproval.approver?.first_name ?? ''} ${mainApproval.approver?.last_name ?? ''}`.trim()
              : '..............................'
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

function CheckboxRow({
  label,
  trailing,
  checked,
}: {
  label: string;
  trailing?: string;
  checked?: boolean;
}) {
  return (
    <View style={styles.checkboxRow}>
      <View style={checked ? [styles.checkboxBox, styles.checkboxChecked] : styles.checkboxBox} />
      <Text style={styles.checkboxLabel}>
        {label}
        {trailing ? ` ${trailing}` : ''}
      </Text>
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
          {qr && <Image src={qr} style={{ width: 70, height: 70 }} />}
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
  section: { marginBottom: 6 },
  fieldRow: { flexDirection: 'row', marginBottom: 4, fontSize: 9.5 },
  fieldLabel: { width: 110 },
  fieldColon: { width: 10, textAlign: 'center' },
  fieldValue: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    paddingBottom: 2,
  },
  label: { fontSize: 9.5, marginBottom: 3 },

  checkboxGroup: { marginLeft: 120, marginTop: 2 },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 5 },

  checkboxBox: {
    width: 11,
    height: 11,
    borderWidth: 1,
    borderColor: '#000',
    marginRight: 8,
  },
  checkboxLabel: { fontSize: 9.5, lineHeight: 1.3 },
  checkboxChecked: { backgroundColor: '#000' },

  reasonBox: {
    minHeight: 54,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 8,
    padding: 6,
  },
  reasonText: { fontSize: 9.5, lineHeight: 1.35 },

  statement: { fontSize: 8.8, marginTop: 4, marginBottom: 8, lineHeight: 1.35 },
  date: { fontSize: 9.5, marginBottom: 8 },

  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  signatureBox: { width: '30%', alignItems: 'center' },
  signatureCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#142333',
    borderRadius: 6,
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  signaturePlaceholder: {
    width: 72,
    height: 72,
    borderWidth: 0.8,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  signatureLine: {
    width: '90%',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    borderStyle: 'dotted',
    marginVertical: 6,
  },
  signatureName: { fontSize: 9, marginTop: 4, marginBottom: 2 },
  signatureRole: { fontSize: 8, color: '#777' },
  muted: { color: '#aaa', fontStyle: 'italic' },
  empty: {},
});
