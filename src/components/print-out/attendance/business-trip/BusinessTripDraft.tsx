import React from 'react';
import Layout from '../../layout/Layout';
import { IContract } from '@/types/contract';
import { View, Text, StyleSheet } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

interface BusinessTripPdfDraftProps {
  contractMe?: IContract;
}

export default function BusinessPdfDraft({ contractMe }: BusinessTripPdfDraftProps) {
  const today = format(new Date(), 'dd MMMM yyyy', { locale: localeID });

  const atasan =
    [contractMe?.manager, contractMe?.supervisor, contractMe?.director].find(Boolean) || null;

  return (
    <Layout>
      {/* ===== Title ===== */}
      <Text style={styles.title}>SURAT TUGAS / PERJALANAN DINAS</Text>

      {/* ===== Identitas Pemberi Tugas ===== */}
      <View style={styles.section}>
        <Text style={styles.keterangan}>Saya yang bertanda tangan di bawah ini,</Text>
        <Field
          label="Nama"
          value={`${atasan?.first_name ?? ''} ${atasan?.last_name ?? ''}`.trim() || '—'}
        />
        <Field label="Divisi" value={contractMe?.department?.name || '—'} />
        <Field label="Jabatan" value={contractMe?.position?.name || '—'} />
        <Field label="Business Unit / Company" value={contractMe?.company?.name || '—'} />
      </View>

      {/* ===== Identitas yang Ditugaskan ===== */}
      <View style={styles.section}>
        <Text style={styles.keterangan}>Menugaskan kepada,</Text>
        <Field
          label="Nama"
          value={`${contractMe?.user?.first_name} ${contractMe?.user?.last_name}`.trim()}
        />
        <Field label="Divisi" value={contractMe?.department?.name || '—'} />
        <Field label="Jabatan" value={contractMe?.position?.name || '—'} />
        <Field label="Business Unit / Company" value={contractMe?.company?.name || '—'} />
      </View>

      {/* ===== Detail Perjalanan ===== */}
      <View style={styles.section}>
        <FieldRange label="Periode" start=" " end=" " />
        <FieldRange label="Jam" start=" " end=" " />
        <Field label="Tujuan" />
        <Field label="Agenda / Catatan" />
        <Field label="Kendaraan Perusahaan" />
        <Field label="Butuh Biaya" />
      </View>

      {/* ===== Ringkasan Estimasi Biaya & Catatan Laporan ===== */}
      <View style={styles.section} wrap={false}>
        <Text style={styles.sectionTitle}>Ringkasan Estimasi Biaya & Catatan Laporan Dinas</Text>
        <View style={styles.reasonBox}>
          <Text style={styles.text}>
            Diisi rincian estimasi biaya perjalanan dinas (transportasi, akomodasi, uang saku) serta
            ringkasan hasil kegiatan setelah perjalanan dinas selesai dilaksanakan.
          </Text>
        </View>
      </View>

      {/* ===== Paragraf Penutup ===== */}
      <Text style={styles.statement}>
        Demikian surat tugas dinas ini diberikan agar dapat dilaksanakan dengan penuh tanggung
        jawab. Setelah selesai melaksanakan, wajib menyerahkan laporan tertulis kepada pimpinan.
      </Text>

      {/* ===== Tanggal ===== */}
      <Text style={styles.date}>
        {contractMe?.office?.name ?? 'Jakarta'}, {today}
      </Text>

      {/* ===== Tanda Tangan ===== */}
      <View style={styles.signatures} wrap={false}>
        <SignatureBox
          title="Pengaju"
          name={`${contractMe?.user?.first_name} ${contractMe?.user?.last_name}`.trim()}
        />
        <SignatureBox
          title="Atasan Langsung"
          name={
            `${atasan?.first_name ?? ''} ${atasan?.last_name ?? ''}`.trim() ||
            '....................'
          }
        />
        <SignatureBox
          title="Human Capital"
          name={
            `${contractMe?.hr?.first_name ?? ''} ${contractMe?.hr?.last_name ?? ''}`.trim() ||
            '....................'
          }
        />
        <SignatureBox
          title="Finance"
          name={
            `${contractMe?.finance?.first_name ?? ''} ${contractMe?.finance?.last_name ?? ''}`.trim() ||
            '....................'
          }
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

function renderLines(count: number) {
  return Array.from({ length: count }).map((_, i) => <View key={i} style={styles.line} />);
}

/* ================= Styles ================= */

const styles = StyleSheet.create({
  title: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginVertical: 8,
    textDecoration: 'underline',
  },

  section: {
    marginBottom: 8,
  },

  keterangan: {
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
  },
  fieldRow: {
    flexDirection: 'row',
    marginBottom: 4,
    fontSize: 9,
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
    fontSize: 9,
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
    paddingBottom: 2,
    textAlign: 'center',
    fontSize: 9,
  },

  rangeSeparator: {
    width: 30,
    textAlign: 'center',
    fontSize: 9,
  },

  reasonBox: {
    minHeight: 44,
    borderWidth: 0.8,
    borderColor: '#999',
    borderStyle: 'dotted',
    borderRadius: 6,
    padding: 6,
  },

  statement: {
    fontSize: 8.5,
    marginTop: 4,
    marginBottom: 8,
    lineHeight: 1.35,
  },

  date: {
    fontSize: 9,
    marginBottom: 6,
  },

  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },

  signatureBox: {
    width: '23%', // 4 kolom muat
    alignItems: 'center',
  },

  /* CARD LUAR */
  signatureCard: {
    width: '100%',
    borderWidth: 0.8,
    borderColor: '#000',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
  },

  /* AREA TTD / BARCODE */
  signaturePlaceholder: {
    width: 65,
    height: 65,
    borderWidth: 0.8,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 6,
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
    fontSize: 8,
    marginTop: 3,
    marginBottom: 1,
  },

  signatureRole: {
    fontSize: 7,
    color: '#777',
  },

  muted: {
    color: '#aaa',
    fontStyle: 'italic',
  },

  empty: {},

  page: {
    padding: 24,
    fontSize: 10,
  },

  attachmentTitle: {
    fontSize: 12,
    fontWeight: 500,
    textDecoration: 'underline',
    marginBottom: 24,
  },

  sectionTitle: {
    fontSize: 10,
    fontWeight: 500,
    marginBottom: 4,
  },

  text: {
    fontSize: 9,
    marginBottom: 8,
  },

  line: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    marginBottom: 20,
  },
});
