import React, { useMemo } from 'react';
import Layout from '../../layout/Layout';
import { IUser } from '@/types/employee';
import { IBusinessTrip } from '@/types/attendance';
import { View, Text, StyleSheet, Image } from '@react-pdf/renderer';
import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, formatToTimeString } from '@/utils/datetime';
import { cdnUrl } from '@/utils/cdn';

interface BusinessTripPdfFinalProps {
  user: IUser;
  businessTrip: IBusinessTrip;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

export default function BusinessTripPdfFinal({ user, businessTrip }: BusinessTripPdfFinalProps) {
  /* ================= QR URL ================= */

  const businessTripVerifyUrl = buildRequestVerifyUrl('businessTrip', businessTrip.id);
  const businessTripQr = businessTripVerifyUrl ? buildQrImageUrl(businessTripVerifyUrl) : null;

  //=================================================================================
  const directSupervisor = useMemo(() => {
    return businessTrip.approvals?.slice().sort((a, b) => a.step_order - b.step_order)[0];
  }, [businessTrip.approvals]);

  const managerSource = directSupervisor?.approver || user?.manager;

  //=================================================================================

  const mainApproval = useMemo(() => {
    const priority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return priority
      .map((level) => businessTrip.approvals?.find((a) => upper(a?.approver_level) === level))
      .find(Boolean);
  }, [businessTrip.approvals]);
  const approvedMainApproval = useMemo(() => {
    return mainApproval && ['APPROVE', 'APPROVED'].includes(upper(mainApproval.status))
      ? mainApproval
      : null;
  }, [mainApproval]);

  const mainVerifyUrl = approvedMainApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedMainApproval.id)
    : null;
  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //=================================================================================
  const memberInfo = useMemo(() => {
    return getMemberInfo(businessTrip.members);
  }, [businessTrip.members]);

  //=================================================================================
  const hrApproval = useMemo(
    () => businessTrip.approvals?.find((a) => upper(a?.approver_level) === 'HR'),
    [businessTrip.approvals]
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

  //=================================================================================
  const financeApproval = businessTrip.trip_advances?.find((a) => a.status === 'DISBURSED');
  const financeVerifyUrl = financeApproval
    ? buildApprovalVerifyUrl('businessTrip', financeApproval.id)
    : null;

  const financeQr = financeVerifyUrl ? buildQrImageUrl(financeVerifyUrl) : null;

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>SURAT TUGAS / PERJALANAN DINAS</Text>
      <Text style={styles.subTitle}>{businessTrip.type_info?.name || '-'}</Text>

      {/* ===== Identitas Pemberi Tugas & Yang Ditugaskan (2 Kolom) ===== */}
      <View
        style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}
        wrap={false}
      >
        <View style={{ width: '48.5%' }}>
          <Text style={styles.keterangan}>Pemberi Tugas:</Text>
          <Field
            label="Nama"
            value={`${managerSource?.first_name ?? ''} ${managerSource?.last_name ?? ''}`.trim()}
          />
          <Field label="Divisi" value={managerSource?.department?.name || '—'} />
          <Field label="Jabatan" value={managerSource?.position?.name || '—'} />
          <Field label="Perusahaan" value={managerSource?.company?.name || '—'} />
        </View>

        <View style={{ width: '48.5%' }}>
          <Text style={styles.keterangan}>Menugaskan Kepada:</Text>
          <Field label="Nama" value={memberInfo.names} />
          <Field label="Divisi" value={memberInfo.departments} />
          <Field label="Jabatan" value={memberInfo.positions} />
          <Field label="Perusahaan" value={memberInfo.companies} />
        </View>
      </View>

      {/* ===== Detail Perjalanan ===== */}
      <View style={styles.section} wrap={false}>
        <FieldRange
          label="Periode"
          start={formatDateLong(businessTrip.start_date)}
          end={formatDateLong(businessTrip.end_date)}
        />
        <FieldRange
          label="Jam"
          start={formatToTimeString(businessTrip.start_time)}
          end={formatToTimeString(businessTrip.end_time)}
        />
        <Field label="Tujuan" value={businessTrip.trip_detail?.trip_destination || '-'} />
        <Field label="Agenda / Catatan" value={businessTrip.note || '-'} />
        <Field
          label="Kendaraan & Biaya"
          value={`Kendaraan Kantor: ${
            businessTrip.trip_detail.requires_company_vehicle ? 'Ya' : 'Tidak'
          }  |  Kasbon / Biaya Dinas: ${businessTrip.trip_detail.needs_cash_advance ? 'Ya' : 'Tidak'}`}
        />
      </View>

      {/* ================== ESTIMASI & REALISASI BIAYA ================== */}
      <View style={styles.section} wrap={false}>
        <Text style={styles.sectionTitle}>Rincian Estimasi & Realisasi Biaya Perjalanan Dinas</Text>
        {businessTrip.trip_advances?.length ? (
          <View style={styles.costTable} wrap={false}>
            <View style={styles.tableRowHeader}>
              <Text style={[styles.colLabel, { color: '#fff' }]}>Item Biaya</Text>
              <Text style={[styles.col, { color: '#fff' }]}>Pengajuan</Text>
              <Text style={[styles.col, { color: '#fff' }]}>Disetujui</Text>
              <Text style={[styles.col, { color: '#fff' }]}>Realisasi</Text>
              <Text style={[styles.col, { color: '#fff' }]}>Selisih</Text>
            </View>

            {businessTrip.trip_advances[0].items.map((item) => {
              const selisih = item.realized_amount - (item.approved_amount || item.amount);

              return (
                <View key={item.id} style={styles.tableRow} wrap={false}>
                  <Text style={styles.colLabel}>{item.label}</Text>
                  <Text style={styles.col}>Rp {item.amount.toLocaleString('id-ID')}</Text>
                  <Text style={styles.col}>Rp {item.approved_amount.toLocaleString('id-ID')}</Text>
                  <Text style={styles.col}>Rp {item.realized_amount.toLocaleString('id-ID')}</Text>
                  <Text style={styles.col}>
                    {selisih === 0
                      ? 'Rp 0'
                      : selisih > 0
                        ? `+ Rp ${selisih.toLocaleString('id-ID')}`
                        : `- Rp ${Math.abs(selisih).toLocaleString('id-ID')}`}
                  </Text>
                </View>
              );
            })}

            <View style={styles.tableRowTotal} wrap={false}>
              <Text style={styles.colLabel}>Grand Total</Text>
              <Text style={styles.col}>
                Rp {businessTrip.trip_advances[0].amount.toLocaleString('id-ID')}
              </Text>
              <Text style={styles.col}>
                Rp {businessTrip.trip_advances[0].approved_amount.toLocaleString('id-ID')}
              </Text>
              <Text style={styles.col}>
                Rp {businessTrip.trip_advances[0].realized_amount.toLocaleString('id-ID')}
              </Text>
              <Text style={styles.col}>
                {businessTrip.trip_advances[0].difference_amount === 0
                  ? 'Rp 0'
                  : businessTrip.trip_advances[0].difference_amount > 0
                    ? `+ Rp ${businessTrip.trip_advances[0].difference_amount.toLocaleString('id-ID')}`
                    : `- Rp ${Math.abs(
                        businessTrip.trip_advances[0].difference_amount
                      ).toLocaleString('id-ID')}`}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.text}>Tidak ada (pengajuan tidak membutuhkan biaya).</Text>
        )}
      </View>

      {/* ================== LAPORAN DINAS ================== */}
      <View style={styles.section} wrap={false}>
        <Text style={styles.sectionTitle}>Ringkasan Laporan Perjalanan Dinas</Text>
        <View style={styles.notesBox}>
          <Text style={styles.notesText}>
            <Text style={styles.notesLabel}>Ringkasan: </Text>
            {businessTrip.trip_report?.summary || 'Laporan hasil perjalanan dinas sesuai agenda.'}
          </Text>
          {businessTrip.trip_report?.detail ? (
            <Text style={[styles.notesText, { marginTop: 3 }]}>
              <Text style={styles.notesLabel}>Detail: </Text>
              {businessTrip.trip_report.detail}
            </Text>
          ) : null}
        </View>
      </View>

      {/* ===== Paragraf Penutup & Tanggal ===== */}
      <Text style={styles.statement}>
        Demikian surat tugas dinas ini diberikan agar dapat dilaksanakan dengan penuh tanggung
        jawab. Setelah selesai melaksanakan, wajib menyerahkan laporan tertulis kepada pimpinan.
      </Text>

      <Text style={styles.date}>
        {user.office?.name ?? 'Jakarta'}, {formatDateLong(businessTrip.created_at)}
      </Text>

      {/* ===== Tanda Tangan ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox
          title="Pengaju"
          name={`${user.first_name} ${user.last_name}`.trim()}
          qr={businessTripQr}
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
        <SignatureBox
          title="Finance"
          name={
            businessTrip.id
              ? `${financeApproval?.approved_by_first_name ?? ''} ${financeApproval?.approved_by_last_name ?? ''}`.trim()
              : '..............................'
          }
          muted={!businessTrip.id}
          qr={financeQr}
        />
      </View>

      {/* ================== ATTACHMENT (JIKA ADA) ================== */}
      {businessTrip.attachments && businessTrip.attachments.length > 0 ? (
        <View style={[styles.section, { marginTop: 10 }]}>
          <Text style={styles.sectionTitle}>Lampiran Bukti Perjalanan Dinas</Text>
          {businessTrip.attachments.map((file, i) => (
            <View key={i} style={styles.attachmentBox} wrap={false}>
              <Text style={styles.attachmentName}>{file.filename}</Text>
              {/\.(webp|jpg|jpeg|png)$/i.test(file.url) ? (
                <Image src={cdnUrl(file.url)} style={styles.attachmentImage} />
              ) : (
                <Text style={styles.textSmall}>File terlampir (PDF / BIN / DOC)</Text>
              )}
            </View>
          ))}
        </View>
      ) : null}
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

function FieldRange({ label, start, end }: { label: string; start?: string; end?: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldColon}>:</Text>

      <View style={styles.rangeContainer}>
        <Text style={styles.rangeBox}>{start || ' '}</Text>
        <Text style={styles.rangeSeparator}>s/d</Text>
        <Text style={styles.rangeBox}>{end || ' '}</Text>
      </View>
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
          {qr && <Image src={qr} style={{ width: 48, height: 48 }} />}
        </View>

        <View style={styles.signatureLine} />

        <Text style={[styles.signatureName, muted ? styles.muted : styles.empty]}>{name}</Text>
        <Text style={styles.signatureRole}>{title}</Text>
      </View>
    </View>
  );
}

function renderLines(count: number) {
  return Array.from({ length: count }).map((_, i) => <View key={i} style={styles.line} />);
}

function getMemberInfo(members: any[] = []) {
  const names: string[] = [];
  const departments: string[] = [];
  const positions: string[] = [];
  const companies: string[] = [];

  members.forEach((m) => {
    const u = m.user;
    if (!u) return;

    // ===== NAMA =====
    const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim();
    if (fullName) names.push(fullName);

    // ===== DIVISI =====
    if (u.department?.name) {
      departments.push(u.department.name);
    }

    // ===== JABATAN =====
    if (u.position?.name) {
      positions.push(u.position.name);
    }

    // ===== COMPANY =====
    if (u.company?.name) {
      companies.push(u.company.name);
    }
  });

  return {
    names: [...new Set(names)].join(', ') || '-',
    departments: [...new Set(departments)].join(', ') || '—',
    positions: [...new Set(positions)].join(', ') || '—',
    companies: [...new Set(companies)].join(', ') || '—',
  };
}

/* ================= Styles ================= */

const styles = StyleSheet.create({
  title: {
    fontSize: 11.5,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginVertical: 2,
    textDecoration: 'underline',
  },

  subTitle: {
    fontSize: 9.5,
    textAlign: 'center',
    marginBottom: 8,
    color: '#475569',
  },

  section: {
    marginBottom: 7,
  },

  keterangan: {
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: '#142333',
  },
  fieldRow: {
    flexDirection: 'row',
    marginBottom: 3.5,
    fontSize: 8.5,
  },

  fieldLabel: {
    width: 85,
  },

  fieldColon: {
    width: 8,
    textAlign: 'center',
  },

  fieldValue: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    paddingBottom: 1.5,
  },

  label: {
    fontSize: 8.5,
    marginBottom: 3,
  },

  rangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  rangeBox: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    paddingBottom: 1.5,
    fontSize: 8.5,
  },

  rangeSeparator: {
    width: 24,
    textAlign: 'center',
    fontSize: 8.5,
  },

  reasonBox: {
    minHeight: 40,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 6,
    padding: 5,
  },

  statement: {
    fontSize: 8.2,
    marginTop: 3,
    marginBottom: 5,
    lineHeight: 1.3,
  },

  date: {
    fontSize: 8.5,
    marginBottom: 5,
  },

  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },

  signatureBox: {
    width: '23.5%',
    alignItems: 'center',
  },

  /* CARD LUAR */
  signatureCard: {
    width: '100%',
    borderWidth: 0.8,
    borderColor: '#142333',
    borderRadius: 5,
    paddingVertical: 5,
    paddingHorizontal: 5,
    alignItems: 'center',
  },

  /* AREA TTD / BARCODE */
  signaturePlaceholder: {
    width: 56,
    height: 56,
    borderWidth: 0.8,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  placeholderText: {
    fontSize: 7.5,
    color: '#bbb',
    textAlign: 'center',
    lineHeight: 1.3,
  },

  /* GARIS TITIK-TITIK */
  signatureLine: {
    width: '90%',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    borderStyle: 'dotted',
    marginVertical: 4,
  },

  signatureName: {
    fontSize: 7.5,
    marginTop: 2,
    marginBottom: 1,
  },

  signatureRole: {
    fontSize: 6.8,
    color: '#777',
  },

  muted: {
    color: '#aaa',
    fontStyle: 'italic',
  },

  empty: {},

  page: {
    padding: 16,
    fontSize: 9,
  },

  attachmentTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    textDecoration: 'underline',
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 8.8,
    fontFamily: 'Helvetica-Bold',
    color: '#142333',
    marginBottom: 3,
  },

  text: {
    fontSize: 8.2,
    marginBottom: 4,
  },

  line: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    marginBottom: 10,
  },

  attachmentBox: {
    borderWidth: 0.5,
    borderColor: '#ccc',
    padding: 6,
    marginBottom: 8,
  },

  attachmentName: {
    fontSize: 8.2,
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
  },

  attachmentImage: {
    width: '100%',
    height: 150,
    objectFit: 'contain',
  },

  textSmall: {
    fontSize: 7.5,
    color: '#666',
  },

  costTable: {
    borderWidth: 0.8,
    borderColor: '#cbd5e1',
  },

  tableRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#142333',
    color: '#fff',
    paddingVertical: 3.5,
    paddingHorizontal: 5,
  },

  tableRow: {
    flexDirection: 'row',
    paddingVertical: 3,
    paddingHorizontal: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
  },

  tableRowTotal: {
    flexDirection: 'row',
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    borderTopWidth: 1,
    borderTopColor: '#142333',
    backgroundColor: '#f8fafc',
  },

  colLabel: {
    flex: 2,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },

  col: {
    flex: 1,
    fontSize: 8,
    textAlign: 'right',
  },

  notesBox: {
    borderWidth: 0.8,
    borderColor: '#cbd5e1',
    borderRadius: 4,
    padding: 6,
    minHeight: 34,
    fontSize: 8.2,
    backgroundColor: '#f8fafc',
  },

  notesLabel: {
    fontSize: 8.2,
    fontFamily: 'Helvetica-Bold',
  },

  notesText: {
    fontSize: 8.2,
    lineHeight: 1.3,
  },
});
