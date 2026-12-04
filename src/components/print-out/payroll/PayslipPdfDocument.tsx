import React from 'react';
import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';

export interface PayslipPdfItem {
  label: string;
  sublabel?: string;
  amount: number;
  highlight?: boolean;
  danger?: boolean;
}

export interface PayslipPdfProps {
  appName: string;
  companyLegalName: string;
  companyAddress: string;
  companyNPWP: string;
  invoiceNumber: string;
  periodLabel: string;
  cutoffDay: number;
  payDay: number;
  employeeName: string;
  employeeNip: string;
  positionTitle: string;
  resolvedLevel: string;
  departmentName: string;
  officeName: string;
  ptkpStatus: string;
  terCategory: string;
  bankDisplay: string;
  earningsItems: PayslipPdfItem[];
  deductionItems: PayslipPdfItem[];
  bpjsCompanyBenefitDesc: string;
  bpjsCompanyBenefitTotal: number;
  taxBearerLabel: string;
  taxMethodLabel: string;
  totalGrossEarnings: number;
  totalDeductions: number;
  takeHomePay: number;
  terbilangText: string;
  regulationName: string;
  formulaSummary: string;
  breakdownSteps: string[];
  signatoryName: string;
  signatoryTitle: string;
  footerNote: string;
  workingHoursText: string;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 24,
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: '#172330',
    backgroundColor: '#FFFFFF',
  },
  sheet: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    overflow: 'hidden',
  },
  /* HEADER */
  header: {
    backgroundColor: '#142333',
    color: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '63%',
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 6,
    backgroundColor: '#1E3A5F',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    padding: 4,
  },
  logoImg: {
    width: 24,
    height: 24,
    objectFit: 'contain',
  },
  brandTextWrap: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#6EE7B7',
    letterSpacing: 1,
    marginBottom: 2,
  },
  companyTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  companyAddr: {
    fontSize: 7.5,
    color: '#CBD5E1',
    lineHeight: 1.3,
  },
  companyNpwp: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#93C5FD',
    marginTop: 3,
  },
  stampRight: {
    width: '35%',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    alignItems: 'flex-end',
  },
  verifiedBadge: {
    backgroundColor: '#065F46',
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  verifiedBadgeText: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: '#A7F3D0',
    letterSpacing: 0.6,
  },
  invoiceNo: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  periodText: {
    fontSize: 8,
    color: '#E2E8F0',
  },
  cutoffText: {
    fontSize: 7,
    color: '#94A3B8',
    marginTop: 2,
  },

  /* METADATA 4-COL GRID */
  metaBar: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  metaCol: {
    width: '25%',
    paddingRight: 8,
  },
  metaLabel: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
    marginBottom: 1,
  },
  metaSub: {
    fontSize: 7.5,
    color: '#475569',
  },

  /* TWO COLUMNS: EARNINGS VS DEDUCTIONS */
  columnsWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  colBox: {
    width: '48.8%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 5,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  colHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  colHeadTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
  },
  colHeadCurrency: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#475569',
  },
  rowsContainer: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    flexGrow: 1,
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4.5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  rowItemHighlight: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 4,
    borderRadius: 2,
  },
  rowItemDanger: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 4,
    borderRadius: 2,
  },
  rowLabelWrap: {
    width: '66%',
    paddingRight: 4,
  },
  rowLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#1E293B',
  },
  rowSublabel: {
    fontSize: 6.8,
    color: '#64748B',
    marginTop: 1,
  },
  rowAmount: {
    width: '34%',
    textAlign: 'right',
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
  },
  subBox: {
    marginHorizontal: 10,
    marginBottom: 6,
    marginTop: 4,
    paddingVertical: 5,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 0.5,
    borderColor: '#CBD5E1',
    borderRadius: 4,
  },
  subBoxTitle: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: '#475569',
    marginBottom: 2,
  },
  subBoxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subBoxDesc: {
    fontSize: 7,
    color: '#334155',
    width: '70%',
  },
  subBoxVal: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    width: '30%',
    textAlign: 'right',
  },
  colFootEarnings: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderTopWidth: 1,
    borderTopColor: '#A7F3D0',
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  colFootDeductions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderTopWidth: 1,
    borderTopColor: '#FECACA',
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  colFootLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
  },
  colFootValEarnings: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#047857',
  },
  colFootValDeductions: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#B91C1C',
  },

  /* TAX AUDIT BOX */
  taxAuditBox: {
    marginHorizontal: 14,
    marginBottom: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 5,
  },
  taxAuditHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    paddingBottom: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: '#CBD5E1',
  },
  taxAuditTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F172A',
  },
  taxAuditSummary: {
    fontSize: 7.2,
    color: '#334155',
    marginTop: 1,
  },
  taxRegBadge: {
    backgroundColor: '#E0F2FE',
    borderWidth: 0.5,
    borderColor: '#7DD3FC',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 3,
  },
  taxRegBadgeText: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: '#0369A1',
  },
  taxStepsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  taxStepItem: {
    width: '49%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 3,
  },
  taxStepBullet: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0D9488',
    marginRight: 4,
  },
  taxStepText: {
    fontSize: 7.2,
    color: '#334155',
    flex: 1,
    lineHeight: 1.25,
  },

  /* TAKE HOME PAY KWITANSI BANNER */
  thpBanner: {
    marginHorizontal: 14,
    marginBottom: 10,
    backgroundColor: '#142333',
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thpLeft: {
    width: '65%',
    paddingRight: 10,
  },
  thpEyebrow: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#6EE7B7',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  thpAmount: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  thpTerbilang: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Oblique',
    color: '#CBD5E1',
    lineHeight: 1.3,
  },
  thpSignBox: {
    width: '33%',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  thpSignDate: {
    fontSize: 6.8,
    color: '#94A3B8',
    marginBottom: 4,
  },
  thpQrBadge: {
    backgroundColor: '#064E3B',
    borderWidth: 0.5,
    borderColor: '#10B981',
    borderRadius: 3,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginBottom: 5,
  },
  thpQrText: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: '#6EE7B7',
    letterSpacing: 0.5,
  },
  thpSignName: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
  },
  thpSignTitle: {
    fontSize: 7,
    color: '#94A3B8',
    marginTop: 1,
  },

  /* FOOTER */
  footer: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  footerNote: {
    fontSize: 7,
    color: '#475569',
    marginBottom: 4,
    lineHeight: 1.3,
  },
  footerMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerMetaText: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#334155',
  },
});

const formatIdr = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

export default function PayslipPdfDocument(props: PayslipPdfProps) {
  return (
    <Document title={`Slip Gaji ${props.employeeName} - ${props.periodLabel}`}>
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.sheet} wrap={false}>
          {/* HEADER */}
          <View style={styles.header} wrap={false}>
            <View style={styles.brandLeft}>
              <View style={styles.logoBox}>
                <Image src="/branding/jkerp-mark.png" style={styles.logoImg} />
              </View>
              <View style={styles.brandTextWrap}>
                <Text style={styles.eyebrow}>
                  {props.appName.toUpperCase()} • E-PAYSLIP & OFFICIAL RECEIPT
                </Text>
                <Text style={styles.companyTitle}>{props.companyLegalName}</Text>
                <Text style={styles.companyAddr}>{props.companyAddress}</Text>
                <Text style={styles.companyNpwp}>NPWP Pemotong: {props.companyNPWP}</Text>
              </View>
            </View>

            <View style={styles.stampRight}>
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedBadgeText}>LUNAS • TERVERIFIKASI</Text>
              </View>
              <Text style={styles.invoiceNo}>{props.invoiceNumber}</Text>
              <Text style={styles.periodText}>Periode: {props.periodLabel}</Text>
              <Text style={styles.cutoffText}>
                Cut-off Tgl {props.cutoffDay} • Payday Tgl {props.payDay}
              </Text>
            </View>
          </View>

          {/* 4-COLUMN EMPLOYEE METADATA */}
          <View style={styles.metaBar} wrap={false}>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>NAMA KARYAWAN & NIP</Text>
              <Text style={styles.metaValue}>{props.employeeName}</Text>
              <Text style={styles.metaSub}>{props.employeeNip}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>JABATAN & LEVEL</Text>
              <Text style={styles.metaValue}>{props.positionTitle}</Text>
              <Text style={styles.metaSub}>Level: {props.resolvedLevel}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>DIVISI & LOKASI KANTOR</Text>
              <Text style={styles.metaValue}>{props.departmentName}</Text>
              <Text style={styles.metaSub}>{props.officeName}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>PAJAK PTKP & REKENING</Text>
              <Text style={styles.metaValue}>
                {props.ptkpStatus} (TER {props.terCategory})
              </Text>
              <Text style={styles.metaSub}>{props.bankDisplay}</Text>
            </View>
          </View>

          {/* TWO COLUMNS: EARNINGS & DEDUCTIONS */}
          <View style={styles.columnsWrap} wrap={false}>
            {/* COLUMN A: EARNINGS */}
            <View style={styles.colBox}>
              <View>
                <View style={styles.colHead}>
                  <Text style={styles.colHeadTitle}>A. Rincian Penerimaan (Earnings)</Text>
                  <Text style={styles.colHeadCurrency}>IDR (Rp)</Text>
                </View>
                <View style={styles.rowsContainer}>
                  {props.earningsItems.map((item, idx) => (
                    <View
                      key={`${item.label}-${idx}`}
                      style={[styles.rowItem, item.highlight ? styles.rowItemHighlight : {}]}
                    >
                      <View style={styles.rowLabelWrap}>
                        <Text style={styles.rowLabel}>{item.label}</Text>
                        {item.sublabel ? (
                          <Text style={styles.rowSublabel}>{item.sublabel}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.rowAmount}>{formatIdr(item.amount)}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View>
                <View style={styles.subBox}>
                  <Text style={styles.subBoxTitle}>
                    Benefit Ditanggung Perusahaan (Non-Tunai / Objek Pajak TER):
                  </Text>
                  <View style={styles.subBoxRow}>
                    <Text style={styles.subBoxDesc}>{props.bpjsCompanyBenefitDesc}</Text>
                    <Text style={styles.subBoxVal}>{formatIdr(props.bpjsCompanyBenefitTotal)}</Text>
                  </View>
                </View>
                <View style={styles.colFootEarnings}>
                  <Text style={styles.colFootLabel}>Total Penerimaan Kotor (Gross)</Text>
                  <Text style={styles.colFootValEarnings}>
                    {formatIdr(props.totalGrossEarnings)}
                  </Text>
                </View>
              </View>
            </View>

            {/* COLUMN B: DEDUCTIONS */}
            <View style={styles.colBox}>
              <View>
                <View style={styles.colHead}>
                  <Text style={styles.colHeadTitle}>B. Potongan & Pajak (Deductions)</Text>
                  <Text style={styles.colHeadCurrency}>IDR (Rp)</Text>
                </View>
                <View style={styles.rowsContainer}>
                  {props.deductionItems.map((item, idx) => (
                    <View
                      key={`${item.label}-${idx}`}
                      style={[styles.rowItem, item.danger ? styles.rowItemDanger : {}]}
                    >
                      <View style={styles.rowLabelWrap}>
                        <Text style={styles.rowLabel}>{item.label}</Text>
                        {item.sublabel ? (
                          <Text style={styles.rowSublabel}>{item.sublabel}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.rowAmount}>{formatIdr(item.amount)}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View>
                <View style={styles.subBox}>
                  <Text style={styles.subBoxTitle}>Skema Penanggung Pajak Aktif:</Text>
                  <View style={styles.subBoxRow}>
                    <Text style={styles.subBoxDesc}>{props.taxBearerLabel}</Text>
                    <Text style={styles.subBoxVal}>{props.taxMethodLabel}</Text>
                  </View>
                </View>
                <View style={styles.colFootDeductions}>
                  <Text style={styles.colFootLabel}>Total Potongan (Deductions)</Text>
                  <Text style={styles.colFootValDeductions}>
                    {formatIdr(props.totalDeductions)}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* TRANSPARENT TAX FORMULA AUDIT */}
          <View style={styles.taxAuditBox} wrap={false}>
            <View style={styles.taxAuditHead}>
              <View style={{ width: '72%' }}>
                <Text style={styles.taxAuditTitle}>
                  Rincian Rumus Perhitungan Pajak PPh 21 Otomatis
                </Text>
                <Text style={styles.taxAuditSummary}>{props.formulaSummary}</Text>
              </View>
              <View style={styles.taxRegBadge}>
                <Text style={styles.taxRegBadgeText}>{props.regulationName}</Text>
              </View>
            </View>
            <View style={styles.taxStepsGrid}>
              {props.breakdownSteps.map((step, i) => (
                <View key={`step-${i}`} style={styles.taxStepItem}>
                  <Text style={styles.taxStepBullet}>✓</Text>
                  <Text style={styles.taxStepText}>{step}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* TAKE HOME PAY KWITANSI BANNER */}
          <View style={styles.thpBanner} wrap={false}>
            <View style={styles.thpLeft}>
              <Text style={styles.thpEyebrow}>GAJI BERSIH DITERIMA (TAKE HOME PAY / NET PAY)</Text>
              <Text style={styles.thpAmount}>{formatIdr(props.takeHomePay)}</Text>
              <Text style={styles.thpTerbilang}>Terbilang: # {props.terbilangText} #</Text>
            </View>
            <View style={styles.thpSignBox}>
              <Text style={styles.thpSignDate}>
                Jakarta, {props.payDay} {props.periodLabel}
              </Text>
              <View style={styles.thpQrBadge}>
                <Text style={styles.thpQrText}>✓ VERIFIED DIGITAL SIGNATURE</Text>
              </View>
              <Text style={styles.thpSignName}>{props.signatoryName}</Text>
              <Text style={styles.thpSignTitle}>{props.signatoryTitle}</Text>
            </View>
          </View>

          {/* OFFICIAL FOOTER */}
          <View style={styles.footer} wrap={false}>
            <Text style={styles.footerNote}>{props.footerNote}</Text>
            <View style={styles.footerMetaRow}>
              <Text style={styles.footerMetaText}>
                Metode Transfer: Payroll Bank {props.bankDisplay}
              </Text>
              <Text style={styles.footerMetaText}>Jam Kerja Acuan: {props.workingHoursText}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
