// src/components/print-out/attendance/permit/PermitPdfDraft.tsx

import React from 'react';
import Layout from '../../layout/Layout';
import { IUser } from '@/types/employee';
import { View, Text, StyleSheet } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

interface PermitPdfDraftProps {
  user?: IUser;
}

export default function PermitPdfDraft({ user }: PermitPdfDraftProps) {
  const today = format(new Date(), 'dd MMMM yyyy', { locale: localeID });

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>FORMULIR PERMOHONAN IZIN KARYAWAN</Text>

      {/* ===== Identity ===== */}
      <View style={styles.section}>
        <Field label="Nama" value={`${user?.first_name} ${user?.last_name ?? ''}`.trim()} />
        <Field label="Divisi" value={user?.department?.name || '—'} />
        <Field label="Jabatan" value={user?.position?.name || '—'} />
        <Field label="Business Units" value={user?.company?.name || '—'} />
      </View>

      {/* ===== Keterangan Izin ===== */}
      <View style={styles.section}>
        <View style={styles.fieldRow}>
          <Text style={styles.fieldLabel}>Keterangan Izin</Text>
          <Text style={styles.fieldColon}>:</Text>
          <View style={{ flex: 1 }} />
        </View>

        <View style={styles.checkboxGroup}>
          <CheckboxRow label="Tidak masuk kerja" />
          <CheckboxRow label="Datang terlambat, pukul" trailing="......................" />
          <CheckboxRow label="Pulang awal, pukul" trailing="......................" />
          <CheckboxRow
            label="Meninggalkan jam kerja, dari"
            trailing="...................... s/d ......................"
          />
        </View>
      </View>

      {/* ===== Tanggal Izin ===== */}
      <View style={styles.section}>
        <Field label="Tanggal izin" />
      </View>

      {/* ===== Reason ===== */}
      <View style={styles.section}>
        <Text style={styles.label}>Keterangan / Alasan</Text>
        <View style={styles.reasonBox} />
      </View>

      {/* ===== Statement ===== */}
      <Text style={styles.statement}>
        Demikian formulir permohonan izin ini saya ajukan dan saya setuju serta menerima konsekuensi
        terhadap peraturan perusahaan yang berlaku.
      </Text>

      {/* ===== Date ===== */}
      <Text style={styles.date}>
        {user?.office?.name ?? 'Tangerang'}, {today}
      </Text>

      {/* ===== Signatures ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox
          title="Karyawan"
          name={`${user?.first_name} ${user?.last_name ?? ''}`.trim()}
        />
        <SignatureBox title="Atasan Langsung" name=".............................." muted />
        <SignatureBox title="Human Capital" name=".............................." muted />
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

function CheckboxRow({ label, trailing }: { label: string; trailing?: string }) {
  return (
    <View style={styles.checkboxRow}>
      <View style={styles.checkboxBox} />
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
  placeholderText,
}: {
  title: string;
  name: string;
  muted?: boolean;
  placeholderText?: string;
}) {
  return (
    <View style={styles.signatureBox}>
      <View style={styles.signatureCard}>
        <View style={styles.signaturePlaceholder}>
          {placeholderText && <Text style={styles.placeholderText}>{placeholderText}</Text>}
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
    marginBottom: 8,
  },

  fieldRow: {
    flexDirection: 'row',
    marginBottom: 4,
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
    marginBottom: 3,
  },

  checkboxGroup: {
    marginLeft: 120,
    marginTop: 2,
  },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 5,
  },

  checkboxBox: {
    width: 11,
    height: 11,
    borderWidth: 1,
    borderColor: '#000',
    marginRight: 8,
  },

  checkboxLabel: {
    fontSize: 9.5,
    lineHeight: 1.3,
  },

  reasonBox: {
    height: 54,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 8,
    padding: 6,
  },

  statement: {
    fontSize: 8.8,
    marginTop: 4,
    marginBottom: 8,
    lineHeight: 1.35,
  },

  date: {
    fontSize: 9.5,
    marginBottom: 8,
  },

  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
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
