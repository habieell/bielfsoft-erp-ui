import React from 'react';
import Layout from '../layout/Layout';
import { IUser } from '@/types/employee';
import { View, Text, StyleSheet, Image } from '@react-pdf/renderer';

interface EmployeeProfilePDFProps {
  user: IUser;
}

const DEFAULT_MALE_PHOTO = '/images/employee-pria-default.jpg';
const DEFAULT_FEMALE_PHOTO = '/images/employee-wanita-default.jpg';

const styles = StyleSheet.create({
  docTitleWrap: {
    backgroundColor: '#142333',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  docTitle: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  docBadge: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#6EE7B7',
  },

  topGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardHalf: {
    width: '49%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#F8FAFC',
  },
  cardFull: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    padding: 8,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 8.8,
    fontFamily: 'Helvetica-Bold',
    color: '#142333',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingBottom: 3,
    marginBottom: 6,
    letterSpacing: 0.4,
  },

  headerRow: {
    flexDirection: 'row',
  },
  photoWrapper: {
    width: 62,
    marginRight: 10,
  },
  photo: {
    width: 62,
    height: 82,
    objectFit: 'cover',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
  },
  infoWrapper: {
    flex: 1,
  },

  row: {
    flexDirection: 'row',
    marginBottom: 2.5,
  },
  label: {
    width: 88,
    fontSize: 8,
    color: '#475569',
    fontFamily: 'Helvetica-Bold',
  },
  value: {
    flex: 1,
    fontSize: 8,
    color: '#0F172A',
  },

  twoColGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  col: {
    width: '48.8%',
  },
  subTitle: {
    fontSize: 8.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    marginBottom: 4,
  },
  block: {
    marginBottom: 4,
  },
  eduBlock: {
    marginBottom: 4,
    paddingBottom: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  eduTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
  },
  eduSub: {
    fontSize: 7.5,
    color: '#334155',
  },
  eduMeta: {
    fontSize: 7,
    color: '#64748B',
  },

  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 2,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  tableHeader: {
    backgroundColor: '#142333',
  },
  tableHeaderText: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
  },
  tableCol: {
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: '#CBD5E1',
  },
  lastCol: {
    borderRightWidth: 0,
  },
  colType: { width: '30%' },
  colNumber: { width: '42%' },
  colNote: { width: '28%' },
  tableText: {
    fontSize: 7.5,
    color: '#1E293B',
  },

  colName: { width: '28%' },
  colRelation: { width: '22%' },
  colGender: { width: '12%' },
  colBirth: { width: '20%' },
  colDependent: { width: '18%' },
});

export default function EmployeeProfilePDF({ user }: EmployeeProfilePDFProps) {
  const photoSrc =
    user.photo_url && user.photo_url.length > 0
      ? user.photo_url
      : user.gender === 'F'
        ? DEFAULT_FEMALE_PHOTO
        : DEFAULT_MALE_PHOTO;

  return (
    <Layout>
      <View style={styles.docTitleWrap} wrap={false}>
        <Text style={styles.docTitle}>DOKUMEN PROFIL & BIODATA RESMI KARYAWAN</Text>
        <Text style={styles.docBadge}>NIP: {user?.nip ?? '-'}</Text>
      </View>

      {/* BARIS 1: IDENTITAS & STATUS PEKERJAAN */}
      <View style={styles.topGrid} wrap={false}>
        <View style={styles.cardHalf}>
          <Text style={styles.sectionTitle}>A. IDENTITAS PRIBADI</Text>
          <View style={styles.headerRow}>
            <View style={styles.photoWrapper}>
              <Image src={photoSrc} style={styles.photo} />
            </View>
            <View style={styles.infoWrapper}>
              <View style={styles.row}>
                <Text style={styles.label}>NIP</Text>
                <Text style={styles.value}>: {user?.nip ?? '-'}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Nama Lengkap</Text>
                <Text style={styles.value}>
                  : {user ? `${user.first_name} ${user.last_name}` : '-'}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Jenis Kelamin</Text>
                <Text style={styles.value}>
                  : {user?.gender === 'M' ? 'Laki-laki' : user?.gender === 'F' ? 'Perempuan' : '-'}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Tempat, Tgl Lahir</Text>
                <Text style={styles.value}>
                  :{' '}
                  {user?.birth_place ? `${user.birth_place}, ${formatDate(user.birth_date)}` : '-'}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Status Nikah</Text>
                <Text style={styles.value}>: {user?.marital_status ?? '-'}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Gol. Darah</Text>
                <Text style={styles.value}>: {user?.blood_type ?? '-'}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.cardHalf}>
          <Text style={styles.sectionTitle}>B. STATUS KEPEGAWAIAN & JABATAN</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Perusahaan</Text>
            <Text style={styles.value}>: {user.company?.name ?? '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Kantor / Cabang</Text>
            <Text style={styles.value}>: {user.office?.name ?? '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Departemen</Text>
            <Text style={styles.value}>: {user.department?.name ?? '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Jabatan</Text>
            <Text style={styles.value}>: {user.position?.name ?? '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Jadwal Kerja</Text>
            <Text style={styles.value}>: {user.work_schedule?.name ?? '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status Kontrak</Text>
            <Text style={styles.value}>
              : {user.contract?.id ? (user.contract.status ?? '-') : 'Aktif'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Periode Kontrak</Text>
            <Text style={styles.value}>
              :{' '}
              {user.contract?.start_date
                ? `${new Date(user.contract.start_date).toLocaleDateString('id-ID')} – ${
                    user.contract.end_date
                      ? new Date(user.contract.end_date).toLocaleDateString('id-ID')
                      : 'Sekarang'
                  }`
                : '-'}
            </Text>
          </View>
        </View>
      </View>

      {/* BARIS 2: KONTAK & ALAMAT */}
      <View style={styles.cardFull} wrap={false}>
        <Text style={styles.sectionTitle}>C. KONTAK DARURAT & ALAMAT DOMISILI</Text>
        <View style={styles.twoColGrid}>
          <View style={styles.col}>
            <Text style={styles.subTitle}>Kontak</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Email Utama</Text>
              <Text style={styles.value}>: {user.contacts?.primary_mail ?? user.email ?? '-'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Email Cadangan</Text>
              <Text style={styles.value}>: {user.contacts?.secondary_mail ?? '-'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>No. Handphone</Text>
              <Text style={styles.value}>: {user.contacts?.primary_phone ?? '-'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Kontak Darurat 1</Text>
              <Text style={styles.value}>: {user.contacts?.emergency_contact_1 ?? '-'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Kontak Darurat 2</Text>
              <Text style={styles.value}>: {user.contacts?.emergency_contact_2 ?? '-'}</Text>
            </View>
          </View>

          <View style={styles.col}>
            <Text style={styles.subTitle}>Alamat Tempat Tinggal</Text>
            {user.addresses && user.addresses.length > 0 ? (
              user.addresses.map((addr, idx) => (
                <View key={addr.id ?? idx} style={styles.block}>
                  <Text style={[styles.value, { fontFamily: 'Helvetica-Bold' }]}>
                    {mapAddressType(addr.address_type)}
                  </Text>
                  <Text style={styles.value}>
                    {[
                      addr.street,
                      addr.rt || addr.rw ? `RT/RW ${addr.rt || '-'}/${addr.rw || '-'}` : '',
                      [addr.sub_district, addr.city].filter(Boolean).join(', '),
                      [addr.province, addr.postal_code].filter(Boolean).join(' '),
                      addr.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.value}>-</Text>
            )}
          </View>
        </View>
      </View>

      {/* BARIS 3: PENDIDIKAN & DOKUMEN KARYAWAN */}
      <View style={styles.topGrid} wrap={false}>
        <View style={styles.cardHalf}>
          <Text style={styles.sectionTitle}>D. RIWAYAT PENDIDIKAN</Text>
          {user.educations && user.educations.length > 0 ? (
            [...user.educations]
              .sort(
                (a, b) =>
                  new Date(b.graduation_year ?? '').getTime() -
                  new Date(a.graduation_year ?? '').getTime()
              )
              .map((edu, idx) => (
                <View key={edu.id ?? idx} style={styles.eduBlock}>
                  <Text style={styles.eduTitle}>
                    {mapEducationLevel(edu.level)} – {edu.institution_name}
                  </Text>
                  <Text style={styles.eduSub}>{edu.major}</Text>
                  <Text style={styles.eduMeta}>
                    {edu.entry_year
                      ? `${formatDate(edu.entry_year)} – ${
                          edu.graduation_year ? formatDate(edu.graduation_year) : 'Lulus'
                        }`
                      : '-'}
                    {edu.grade ? ` | IPK: ${edu.grade}` : ''}
                  </Text>
                </View>
              ))
          ) : (
            <Text style={styles.value}>-</Text>
          )}
        </View>

        <View style={styles.cardHalf}>
          <Text style={styles.sectionTitle}>E. DOKUMEN ADMINISTRASI</Text>
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              <View style={[styles.tableCol, styles.colType]}>
                <Text style={styles.tableHeaderText}>Jenis</Text>
              </View>
              <View style={[styles.tableCol, styles.colNumber]}>
                <Text style={styles.tableHeaderText}>Nomor Dokumen</Text>
              </View>
              <View style={[styles.tableCol, styles.colNote, styles.lastCol]}>
                <Text style={styles.tableHeaderText}>Status</Text>
              </View>
            </View>

            {user.documents && user.documents.length > 0 ? (
              user.documents.map((doc, idx) => (
                <View key={doc.id ?? idx} style={styles.tableRow}>
                  <View style={[styles.tableCol, styles.colType]}>
                    <Text style={styles.tableText}>{mapDocumentType(doc.document_type)}</Text>
                  </View>
                  <View style={[styles.tableCol, styles.colNumber]}>
                    <Text style={styles.tableText}>{doc.document_number ?? '-'}</Text>
                  </View>
                  <View style={[styles.tableCol, styles.colNote, styles.lastCol]}>
                    <Text style={styles.tableText}>Terverifikasi</Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.tableRow}>
                <View style={[styles.tableCol, styles.lastCol, { width: '100%' }]}>
                  <Text style={styles.tableText}>Tidak ada dokumen</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* BARIS 4: DATA KELUARGA */}
      <View style={styles.cardFull} wrap={false}>
        <Text style={styles.sectionTitle}>F. DATA ANGGOTA KELUARGA & TANGGUNGAN PTKP</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={[styles.tableCol, styles.colName]}>
              <Text style={styles.tableHeaderText}>Nama Anggota Keluarga</Text>
            </View>
            <View style={[styles.tableCol, styles.colRelation]}>
              <Text style={styles.tableHeaderText}>Hubungan</Text>
            </View>
            <View style={[styles.tableCol, styles.colGender]}>
              <Text style={styles.tableHeaderText}>JK</Text>
            </View>
            <View style={[styles.tableCol, styles.colBirth]}>
              <Text style={styles.tableHeaderText}>Tanggal Lahir</Text>
            </View>
            <View style={[styles.tableCol, styles.colDependent, styles.lastCol]}>
              <Text style={styles.tableHeaderText}>Tanggungan</Text>
            </View>
          </View>

          {user.families && user.families.length > 0 ? (
            user.families.map((fam, idx) => (
              <View key={fam.id ?? idx} style={styles.tableRow}>
                <View style={[styles.tableCol, styles.colName]}>
                  <Text style={styles.tableText}>{fam.name ?? '-'}</Text>
                </View>
                <View style={[styles.tableCol, styles.colRelation]}>
                  <Text style={styles.tableText}>
                    {mapFamilyRelation(fam.relation, fam.order_no)}
                  </Text>
                </View>
                <View style={[styles.tableCol, styles.colGender]}>
                  <Text style={styles.tableText}>
                    {fam.gender === 'M' ? 'L' : fam.gender === 'F' ? 'P' : '-'}
                  </Text>
                </View>
                <View style={[styles.tableCol, styles.colBirth]}>
                  <Text style={styles.tableText}>
                    {fam.birth_date ? formatDate(fam.birth_date) : '-'}
                  </Text>
                </View>
                <View style={[styles.tableCol, styles.colDependent, styles.lastCol]}>
                  <Text style={styles.tableText}>{fam.is_dependent ? 'Ya' : 'Tidak'}</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.tableRow}>
              <View style={[styles.tableCol, styles.lastCol, { width: '100%' }]}>
                <Text style={styles.tableText}>Tidak ada data keluarga</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </Layout>
  );
}

function formatDate(date?: string | null) {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function mapAddressType(type?: string | null) {
  switch (type) {
    case 'OWN_HOME':
      return 'Rumah Pribadi';
    case 'PARENT_HOME':
      return 'Rumah Orang Tua';
    case 'RENTED':
      return 'Kontrakan / Sewa';
    case 'DORM':
      return 'Asrama / Mess';
    case 'OTHER':
      return 'Lainnya';
    default:
      return 'Alamat Domisili';
  }
}

function mapEducationLevel(level?: string | null) {
  switch (level) {
    case 'DOCTORATE':
      return 'Doktor (S3)';
    case 'MASTER':
      return 'Magister (S2)';
    case 'BACHELOR':
      return 'Sarjana (S1)';
    case 'DIPLOMA':
      return 'Diploma';
    case 'VOCATIONAL':
      return 'SMK / Kejuruan';
    case 'UPPER_SECONDARY':
      return 'SMA / Sederajat';
    case 'LOWER_SECONDARY':
      return 'SMP / Sederajat';
    case 'PRIMARY':
      return 'SD';
    default:
      return '-';
  }
}

function mapDocumentType(type?: string | null) {
  switch (type) {
    case 'KTP':
      return 'KTP';
    case 'NPWP':
      return 'NPWP';
    case 'PASSPORT':
      return 'Paspor';
    case 'SIM':
      return 'SIM';
    default:
      return type ?? '-';
  }
}

function mapFamilyRelation(relation?: string | null, order?: number | null) {
  switch (relation) {
    case 'SPOUSE':
      return 'Pasangan';
    case 'CHILD':
      return order ? `Anak ke-${order}` : 'Anak';
    case 'FATHER':
      return 'Ayah';
    case 'MOTHER':
      return 'Ibu';
    default:
      return relation ?? '-';
  }
}
