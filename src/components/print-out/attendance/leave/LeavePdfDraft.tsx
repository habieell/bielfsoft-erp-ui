// src/components/print-out/attendance/leave/LeavePdfDraft.tsx

import React from 'react';
import Layout from '../../layout/Layout';
import { IUser } from '@/types/employee';
import { View, Text, StyleSheet } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

interface LeavePdfDraftProps {
  user?: IUser;
}

export default function LeavePdfDraft({ user }: LeavePdfDraftProps) {
  const today = format(new Date(), 'dd MMMM yyyy', { locale: localeID });

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>FORMULIR PERMOHONAN CUTI KARYAWAN</Text>

      {/* ===== Identity ===== */}
      <View style={styles.section}>
        <Field label="Nama Karyawan" value={`${user?.first_name} ${user?.last_name}`.trim()} />
        <Field label="Divisi" value={user?.department?.name || '—'} />
        <Field label="Jabatan" value={user?.position?.name || '—'} />
        <Field label="Business Units" value={user?.company?.name || '—'} />
        <Field label="Jenis Cuti" />
        <Field label="Periode Cuti" />
      </View>

      {/* ===== Reason ===== */}
      <View style={styles.section}>
        <Text style={styles.label}>Keterangan / Alasan</Text>
        <View style={styles.reasonBox} />
      </View>

      {/* ===== Statement ===== */}
      <Text style={styles.statement}>
        Demikian formulir permohonan cuti ini saya ajukan dengan sebenarnya. Apabila di kemudian
        hari terdapat ketidaksesuaian, saya bersedia menerima konsekuensi sesuai peraturan
        perusahaan yang berlaku.
      </Text>

      {/* ===== Date ===== */}
      <Text style={styles.date}>
        {user?.office?.name ?? 'Tangerang'}, {today}
      </Text>

      {/* ===== Signatures ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox title="Karyawan" name={`${user?.first_name} ${user?.last_name}`.trim()} />
        <SignatureBox title="Atasan Langsung" name="......................................" muted />
        <SignatureBox title="Human Capital" name="......................................" muted />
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
  showPlaceholder = true,
}: {
  title: string;
  name: string;
  muted?: boolean;
  showPlaceholder?: boolean;
}) {
  return (
    <View style={styles.signatureBox}>
      {/* Inner bordered card */}
      <View style={styles.signatureCard}>
        {/* Area tanda tangan / barcode */}
        {showPlaceholder && (
          <View style={styles.signaturePlaceholder}>
            {muted && <Text style={styles.placeholderText}>{/* Menunggu{'\n'}persetujuan */}</Text>}
          </View>
        )}

        {/* Garis horizontal titik-titik */}
        <View style={styles.signatureLine} />

        {/* Nama */}
        <Text style={[styles.signatureName, muted ? styles.muted : styles.empty]}>{name}</Text>

        {/* Role */}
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
    height: 60,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 8,
    padding: 6,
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

  /* CARD LUAR */
  signatureCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#142333',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },

  /* AREA TTD / BARCODE */
  signaturePlaceholder: {
    width: 72,
    height: 72,
    borderWidth: 0.8,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },

  placeholderText: {
    fontSize: 8,
    color: '#bbb',
    textAlign: 'center',
    lineHeight: 1.4,
  },

  /* GARIS TITIK-TITIK */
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
