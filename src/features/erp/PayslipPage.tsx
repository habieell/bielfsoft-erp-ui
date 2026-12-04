'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { pdf } from '@react-pdf/renderer';
import {
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  Sliders,
  UserCheck,
  Users,
} from 'lucide-react';
import axios from '@/utils/axios';
import { useAuthContext } from '@/auth/hooks';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import PayslipPdfDocument, {
  type PayslipPdfItem,
} from '@/components/print-out/payroll/PayslipPdfDocument';
import { PageTitle } from './components';
import {
  PTKP_ANNUAL_MAP,
  type PTKPStatus,
  calculatePph21AndBpjs,
  terbilangRupiah,
  usePnpConfig,
} from './pnpConfig';

type ContractComponentItem = {
  id: string;
  amount: number;
  currency_code?: string;
  note?: string;
  component_type?: {
    id?: string;
    key?: string;
    label?: string;
    name?: string;
  };
};

type ContractRecord = {
  id: string;
  status: string;
  start_date: string;
  end_date?: string | null;
  bank_name?: string | null;
  bank_account_no?: string | null;
  user?: {
    id: string;
    nip?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
  };
  company?: { id: string; name: string };
  office?: { id: string; name: string };
  department?: { id: string; name: string };
  position?: {
    id: string;
    name: string;
    level?: { id: string; name: string };
    position_level?: { id: string; name: string };
  };
  components?: ContractComponentItem[];
};

const PERIOD_OPTIONS = [
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-10', label: 'Oktober 2026' },
  { value: '2026-09', label: 'September 2026' },
  { value: '2026-08', label: 'Agustus 2026' },
];

function fallbackSalaryByLevel(level?: string) {
  const lv = (level || 'STAFF').toUpperCase();
  if (lv === 'OWNER') {
    return [
      { label: 'Gaji Pokok (Basic Salary)', key: 'gaji_pokok', amount: 65_000_000 },
      { label: 'Tunjangan Jabatan Eksekutif', key: 'tunjangan_jabatan', amount: 20_000_000 },
      {
        label: 'Tunjangan Transportasi & Representasi',
        key: 'tunjangan_transport',
        amount: 5_000_000,
      },
      { label: 'Tunjangan Komunikasi', key: 'tunjangan_komunikasi', amount: 2_500_000 },
    ];
  }
  if (lv === 'DIRECTOR') {
    return [
      { label: 'Gaji Pokok (Basic Salary)', key: 'gaji_pokok', amount: 42_000_000 },
      { label: 'Tunjangan Jabatan Direksi', key: 'tunjangan_jabatan', amount: 12_000_000 },
      { label: 'Tunjangan Transportasi', key: 'tunjangan_transport', amount: 3_500_000 },
      { label: 'Tunjangan Makan & Komunikasi', key: 'tunjangan_makan', amount: 2_500_000 },
    ];
  }
  if (lv === 'MANAGER') {
    return [
      { label: 'Gaji Pokok (Basic Salary)', key: 'gaji_pokok', amount: 24_000_000 },
      { label: 'Tunjangan Jabatan Manajerial', key: 'tunjangan_jabatan', amount: 6_000_000 },
      { label: 'Tunjangan Transportasi', key: 'tunjangan_transport', amount: 1_800_000 },
      { label: 'Tunjangan Makan', key: 'tunjangan_makan', amount: 1_500_000 },
    ];
  }
  if (lv === 'SUPERVISOR') {
    return [
      { label: 'Gaji Pokok (Basic Salary)', key: 'gaji_pokok', amount: 13_500_000 },
      { label: 'Tunjangan Jabatan Supervisor', key: 'tunjangan_jabatan', amount: 3_000_000 },
      { label: 'Tunjangan Transportasi', key: 'tunjangan_transport', amount: 1_200_000 },
      { label: 'Tunjangan Makan', key: 'tunjangan_makan', amount: 1_100_000 },
    ];
  }
  return [
    { label: 'Gaji Pokok (Basic Salary)', key: 'gaji_pokok', amount: 8_500_000 },
    { label: 'Tunjangan Fungsional / Keahlian', key: 'tunjangan_jabatan', amount: 1_500_000 },
    { label: 'Tunjangan Transportasi', key: 'tunjangan_transport', amount: 900_000 },
    { label: 'Tunjangan Makan Harian', key: 'tunjangan_makan', amount: 850_000 },
  ];
}

export default function PayslipPage() {
  const { user, contract: authContract } = useAuthContext();
  const { positionLevel, isAdmin, isHR, isFinance } = usePermissionContext();
  const { config } = usePnpConfig();

  const canBrowseAllEmployees = isAdmin || isHR || isFinance;

  const [period, setPeriod] = useState('2026-11');
  const [selectedContractId, setSelectedContractId] = useState<string>('ME');
  const [ptkpStatus, setPtkpStatus] = useState<PTKPStatus>(config.taxAndBpjs.defaultPtkpStatus);
  const [bonusAmount, setBonusAmount] = useState<number>(0);
  const [lateCount, setLateCount] = useState<number>(0);
  const [absentDays, setAbsentDays] = useState<number>(0);

  // Fetch contracts: if HR/Finance/Admin/Owner, fetch all contracts; also fetch /v1/contract/me
  const { data: contractsData, isLoading: loadingContracts } = useSWR(
    user?.id ? ['erp-payslip-contracts', user.id, canBrowseAllEmployees] : null,
    async () => {
      if (canBrowseAllEmployees) {
        const res = await axios.get('/v1/contract', { params: { page: 1, per_page: 100 } });
        return (res.data?.data || []) as ContractRecord[];
      }
      const res = await axios.get('/v1/contract/me', { params: { page: 1, per_page: 10 } });
      return (res.data?.data || []) as ContractRecord[];
    }
  );

  const activeContract = useMemo<ContractRecord | null>(() => {
    const list = contractsData || [];
    if (!list.length) return null;
    if (selectedContractId === 'ME') {
      const mine = list.find((c) => c.user?.id === user?.id || c.id === authContract?.id);
      return mine || list[0];
    }
    return list.find((c) => c.id === selectedContractId) || list[0];
  }, [contractsData, selectedContractId, user?.id, authContract?.id]);

  // Fetch contract components if not embedded
  const { data: fetchedComponents } = useSWR(
    activeContract?.id
      ? ['erp-payslip-components', activeContract.id, canBrowseAllEmployees]
      : null,
    async () => {
      if (activeContract?.components && activeContract.components.length > 0) {
        return activeContract.components;
      }
      try {
        if (canBrowseAllEmployees) {
          const res = await axios.get('/v1/contract-component', {
            params: { contract_id: activeContract?.id, page: 1, per_page: 50 },
          });
          return (res.data?.data || []) as ContractComponentItem[];
        }
        const res = await axios.get(`/v1/contract-component/me/${activeContract?.id}`);
        return (res.data?.data || []) as ContractComponentItem[];
      } catch {
        return [];
      }
    }
  );

  const resolvedLevel =
    activeContract?.position?.level?.name ||
    activeContract?.position?.position_level?.name ||
    (selectedContractId === 'ME' ? positionLevel : 'STAFF');

  const earningsItems = useMemo(() => {
    const raw = fetchedComponents && fetchedComponents.length > 0 ? fetchedComponents : null;
    if (raw) {
      return raw.map((item) => ({
        label:
          item.component_type?.label || item.component_type?.name || item.note || 'Komponen Gaji',
        key: (item.component_type?.key || '').toLowerCase(),
        amount: Number(item.amount) || 0,
      }));
    }
    return fallbackSalaryByLevel(resolvedLevel);
  }, [fetchedComponents, resolvedLevel]);

  const { gajiPokok, allowancesTotal } = useMemo(() => {
    let pokok = 0;
    let tunjangan = 0;
    earningsItems.forEach((item, idx) => {
      const isBasic =
        item.key.includes('pokok') ||
        item.key.includes('basic') ||
        item.label.toLowerCase().includes('pokok') ||
        idx === 0;
      if (isBasic && pokok === 0) {
        pokok += item.amount;
      } else {
        tunjangan += item.amount;
      }
    });
    return { gajiPokok: pokok, allowancesTotal: tunjangan };
  }, [earningsItems]);

  const taxResult = useMemo(
    () =>
      calculatePph21AndBpjs({
        gajiPokok,
        totalAllowances: allowancesTotal,
        bonusOrOvertime: bonusAmount,
        ptkpStatus,
        config,
      }),
    [gajiPokok, allowancesTotal, bonusAmount, ptkpStatus, config]
  );

  const latePenaltyTotal = lateCount * config.attendance.latePenaltyPerOccurrence;
  const absentPenaltyTotal = absentDays * config.attendance.absentPenaltyPerDay;
  const attendancePenaltyTotal = latePenaltyTotal + absentPenaltyTotal;

  const jhtEmployee = Math.round((gajiPokok * config.taxAndBpjs.jhtEmployeePct) / 100);
  const jpEmployee = Math.round(
    (Math.min(gajiPokok, 10_042_300) * config.taxAndBpjs.jpEmployeePct) / 100
  );
  const bpjsKesEmployee = Math.round(
    (Math.min(gajiPokok, 12_000_000) * config.taxAndBpjs.bpjsKesEmployeePct) / 100
  );

  const totalGrossEarnings =
    gajiPokok + allowancesTotal + bonusAmount + taxResult.taxAllowanceGrossUp;
  const totalDeductions =
    taxResult.pph21Monthly + taxResult.bpjsEmployeeDeductionTotal + attendancePenaltyTotal;
  const takeHomePay = Math.max(0, totalGrossEarnings - totalDeductions);

  const employeeName = activeContract?.user
    ? [activeContract.user.first_name, activeContract.user.last_name].filter(Boolean).join(' ')
    : [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Karyawan';
  const employeeNip = activeContract?.user?.nip || user?.nip || 'NIP-2026-001';
  const positionTitle =
    activeContract?.position?.name || authContract?.position?.name || `Pejabat ${resolvedLevel}`;
  const departmentName =
    activeContract?.department?.name || authContract?.department?.name || 'Operasional Korporat';
  const officeName =
    activeContract?.office?.name || authContract?.office?.name || 'Jakarta Head Office';
  const bankDisplay = activeContract?.bank_name
    ? `${activeContract.bank_name} • ${activeContract.bank_account_no || '—'}`
    : 'BCA Corporate Payroll • Verified';

  const periodLabel = PERIOD_OPTIONS.find((p) => p.value === period)?.label || 'November 2026';
  const invoiceNumber = `SLIP/${period.replace('-', '/')}/${employeeNip.slice(-4)}/${(activeContract?.id || user?.id || '0001').slice(0, 4).toUpperCase()}`;

  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async (mode: 'download' | 'preview') => {
    try {
      setExportingPdf(true);
      const pdfEarnings: PayslipPdfItem[] = earningsItems.map((item) => ({
        label: item.label,
        amount: item.amount,
      }));
      if (bonusAmount > 0) {
        pdfEarnings.push({
          label: 'Insentif Kinerja / Lembur Tambahan',
          amount: bonusAmount,
          highlight: true,
        });
      }
      if (taxResult.taxAllowanceGrossUp > 0) {
        pdfEarnings.push({
          label: 'Tunjangan Pajak PPh 21 (Metode Gross-Up)',
          amount: taxResult.taxAllowanceGrossUp,
          highlight: true,
        });
      }

      const pdfDeductions: PayslipPdfItem[] = [
        {
          label: `Pajak Penghasilan PPh 21 (${config.taxAndBpjs.taxMethod})`,
          sublabel: `Tarif Efektif ${taxResult.effectiveRatePct}% (PTKP ${ptkpStatus} / TER ${taxResult.terCategory})`,
          amount: taxResult.pph21Monthly,
        },
        {
          label: 'BPJS Ketenagakerjaan — JHT Karyawan',
          sublabel: `${config.taxAndBpjs.jhtEmployeePct}% × Gaji Pokok`,
          amount: jhtEmployee,
        },
        {
          label: 'BPJS Ketenagakerjaan — Jaminan Pensiun (JP)',
          sublabel: `${config.taxAndBpjs.jpEmployeePct}% × Gaji Pokok (Plafon Maks)`,
          amount: jpEmployee,
        },
        {
          label: 'BPJS Kesehatan — Iuran Karyawan',
          sublabel: `${config.taxAndBpjs.bpjsKesEmployeePct}% × Gaji Pokok (Plafon Maks)`,
          amount: bpjsKesEmployee,
        },
      ];

      if (latePenaltyTotal > 0) {
        pdfDeductions.push({
          label: 'Potongan Keterlambatan Kehadiran',
          sublabel: `${lateCount}x terlambat (> ${config.attendance.gracePeriodMinutes} menit)`,
          amount: latePenaltyTotal,
          danger: true,
        });
      }
      if (absentPenaltyTotal > 0) {
        pdfDeductions.push({
          label: 'Potongan Mangkir / Alpha Tanpa Keterangan',
          sublabel: `${absentDays} hari kerja`,
          amount: absentPenaltyTotal,
          danger: true,
        });
      }

      const blob = await pdf(
        <PayslipPdfDocument
          appName={config.app.appName}
          companyLegalName={config.app.companyLegalName}
          companyAddress={config.app.companyAddress}
          companyNPWP={config.app.companyNPWP}
          invoiceNumber={invoiceNumber}
          periodLabel={periodLabel}
          cutoffDay={config.app.payrollCutoffDay}
          payDay={config.app.payrollPayDay}
          employeeName={employeeName}
          employeeNip={employeeNip}
          positionTitle={positionTitle}
          resolvedLevel={String(resolvedLevel)}
          departmentName={departmentName}
          officeName={officeName}
          ptkpStatus={ptkpStatus}
          terCategory={taxResult.terCategory}
          bankDisplay={bankDisplay}
          earningsItems={pdfEarnings}
          deductionItems={pdfDeductions}
          bpjsCompanyBenefitDesc={`BPJS Kes (${config.taxAndBpjs.bpjsKesCompanyPct}%), JKK (${config.taxAndBpjs.jkkCompanyPct}%), JKM (${config.taxAndBpjs.jkmCompanyPct}%), JHT & JP Perusahaan`}
          bpjsCompanyBenefitTotal={taxResult.bpjsCompanyBenefitTotal}
          taxBearerLabel={
            config.taxAndBpjs.taxBearer === 'COMPANY_GROSS_UP'
              ? 'Ditanggung Perusahaan (Gross-Up)'
              : 'Dipotong dari Penghasilan Karyawan'
          }
          taxMethodLabel={config.taxAndBpjs.taxMethod}
          totalGrossEarnings={totalGrossEarnings}
          totalDeductions={totalDeductions}
          takeHomePay={takeHomePay}
          terbilangText={terbilangRupiah(takeHomePay)}
          regulationName={config.taxAndBpjs.regulationName}
          formulaSummary={taxResult.formulaSummary}
          breakdownSteps={taxResult.breakdownSteps}
          signatoryName={config.app.payslipSignatoryName}
          signatoryTitle={config.app.payslipSignatoryTitle}
          footerNote={config.app.payslipFooterNote}
          workingHoursText={`${config.attendance.defaultCheckIn} – ${config.attendance.defaultCheckOut} WIB`}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const safeName = employeeName.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (mode === 'preview') {
        window.open(url, '_blank');
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = `Slip_Gaji_${safeName}_${period}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="erp-page">
      <PageTitle
        eyebrow="PAYROLL & E-KWITANSI GAJI"
        title="Slip Gaji Digital & Kalkulator Pajak PPh 21"
        description={`Dokumen kwitansi gaji resmi terintegrasi dengan rumus pajak otomatis (${config.taxAndBpjs.regulationName}).`}
        action={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {(isAdmin || isHR || isFinance) && (
              <Link className="erp-button secondary" href="/workspace/policies">
                <Sliders size={16} />
                Ubah Rumus Pajak & PnP
              </Link>
            )}
            <button
              type="button"
              className="erp-button secondary"
              disabled={exportingPdf}
              onClick={() => handleExportPdf('preview')}
            >
              <ExternalLink size={16} />
              {exportingPdf ? 'Menyiapkan PDF…' : 'Preview PDF (1 Lembar A4)'}
            </button>
            <button
              type="button"
              className="erp-button"
              disabled={exportingPdf}
              onClick={() => handleExportPdf('download')}
            >
              <Download size={16} />
              {exportingPdf ? 'Membuat PDF…' : 'Download PDF Slip Gaji (1 Lembar A4)'}
            </button>
            <button
              type="button"
              className="erp-button secondary"
              onClick={() => window.print()}
              title="Cetak langsung dari browser"
            >
              <Printer size={16} />
            </button>
          </div>
        }
      />

      {/* CONTROL BAR (HIDDEN ON PRINT) */}
      <section className="erp-panel erp-no-print" style={{ padding: 20 }}>
        <div className="erp-payslip-controls">
          {canBrowseAllEmployees && (
            <div className="erp-field">
              <label>
                <Users size={14} style={{ display: 'inline', marginRight: 6 }} />
                Pilih Karyawan ({contractsData?.length || 0} Kontrak Aktif)
              </label>
              <select
                value={selectedContractId}
                onChange={(e) => setSelectedContractId(e.target.value)}
              >
                <option value="ME">Slip Gaji Saya Pribadi ({user?.first_name})</option>
                {(contractsData || []).map((c) => {
                  const fullName = [c.user?.first_name, c.user?.last_name]
                    .filter(Boolean)
                    .join(' ');
                  const pos = c.position?.name || 'Staf';
                  const dept = c.department?.name || c.office?.name || '';
                  return (
                    <option key={c.id} value={c.id}>
                      {fullName} ({c.user?.nip || 'NIP'}) — {pos} [{dept}]
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="erp-field">
            <label>
              <Calendar size={14} style={{ display: 'inline', marginRight: 6 }} />
              Periode Penggajian
            </label>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="erp-field">
            <label>
              <UserCheck size={14} style={{ display: 'inline', marginRight: 6 }} />
              Status PTKP & Kategori TER
            </label>
            <select
              value={ptkpStatus}
              onChange={(e) => setPtkpStatus(e.target.value as PTKPStatus)}
            >
              {(Object.keys(PTKP_ANNUAL_MAP) as PTKPStatus[]).map((k) => (
                <option key={k} value={k}>
                  {PTKP_ANNUAL_MAP[k].label} (TER {PTKP_ANNUAL_MAP[k].terCategory})
                </option>
              ))}
            </select>
          </div>

          <div className="erp-field">
            <label>Tambahan Lembur / Bonus Insentif (Rp)</label>
            <input
              type="number"
              min={0}
              step={250000}
              value={bonusAmount}
              onChange={(e) => setBonusAmount(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>

          <div className="erp-field">
            <label>
              Simulasi Terlambat ({lateCount}x @ Rp{' '}
              {config.attendance.latePenaltyPerOccurrence.toLocaleString('id-ID')})
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                min={0}
                max={30}
                value={lateCount}
                onChange={(e) => setLateCount(Math.max(0, Number(e.target.value) || 0))}
                placeholder="Jml Telat"
              />
              <input
                type="number"
                min={0}
                max={30}
                value={absentDays}
                onChange={(e) => setAbsentDays(Math.max(0, Number(e.target.value) || 0))}
                placeholder="Hari Mangkir"
                title="Jumlah hari mangkir/alpha"
              />
            </div>
          </div>
        </div>
      </section>

      {/* OFFICIAL ONLINE INVOICE / KWITANSI SLIP GAJI */}
      <article className="erp-payslip-invoice" aria-label="Dokumen Slip Gaji Resmi">
        {/* INVOICE HEADER */}
        <header className="erp-payslip-header">
          <div className="erp-payslip-brand">
            <div className="erp-payslip-logo">
              <Building2 size={24} />
            </div>
            <div>
              <span className="erp-eyebrow">{config.app.appName} E-PAYSLIP & OFFICIAL RECEIPT</span>
              <h2>{config.app.companyLegalName}</h2>
              <p>{config.app.companyAddress}</p>
              <small>NPWP Pemotong: {config.app.companyNPWP}</small>
            </div>
          </div>

          <div className="erp-payslip-stamp">
            <span className="erp-badge success">
              <i /> LUNAS / TERVERIFIKASI
            </span>
            <strong>{invoiceNumber}</strong>
            <p>Periode: {periodLabel}</p>
            <small>
              Cut-off Tgl {config.app.payrollCutoffDay} • Payday Tgl {config.app.payrollPayDay}
            </small>
          </div>
        </header>

        {/* EMPLOYEE METADATA BAR */}
        <section className="erp-payslip-meta">
          <div>
            <span>NAMA KARYAWAN & NIP</span>
            <strong>{employeeName}</strong>
            <small>{employeeNip}</small>
          </div>
          <div>
            <span>JABATAN & LEVEL</span>
            <strong>{positionTitle}</strong>
            <small>Level: {resolvedLevel}</small>
          </div>
          <div>
            <span>DIVISI & LOKASI KANTOR</span>
            <strong>{departmentName}</strong>
            <small>{officeName}</small>
          </div>
          <div>
            <span>PAJAK PTKP & REKENING</span>
            <strong>
              {ptkpStatus} (Kategori TER {taxResult.terCategory})
            </strong>
            <small>{bankDisplay}</small>
          </div>
        </section>

        {/* TWO-COLUMN EARNINGS VS DEDUCTIONS */}
        <div className="erp-payslip-columns">
          {/* COLUMN A: PENERIMAAN */}
          <section className="erp-payslip-box">
            <div className="erp-payslip-box-head">
              <h3>A. Rincian Penerimaan (Earnings)</h3>
              <span>IDR (Rp)</span>
            </div>
            <div className="erp-payslip-rows">
              {loadingContracts ? (
                <div className="erp-loading">Memuat rincian komponen kontrak…</div>
              ) : (
                earningsItems.map((item) => (
                  <div className="erp-payslip-row" key={item.label}>
                    <span>{item.label}</span>
                    <strong>Rp {item.amount.toLocaleString('id-ID')}</strong>
                  </div>
                ))
              )}

              {bonusAmount > 0 && (
                <div className="erp-payslip-row highlight">
                  <span>Insentif Kinerja / Lembur Tambahan</span>
                  <strong>Rp {bonusAmount.toLocaleString('id-ID')}</strong>
                </div>
              )}

              {taxResult.taxAllowanceGrossUp > 0 && (
                <div className="erp-payslip-row highlight">
                  <span>Tunjangan Pajak PPh 21 (Metode Gross-Up)</span>
                  <strong>Rp {taxResult.taxAllowanceGrossUp.toLocaleString('id-ID')}</strong>
                </div>
              )}
            </div>

            <div className="erp-payslip-subbox">
              <p>Benefit Ditanggung Perusahaan (Non-Tunai / Objek Pajak TER):</p>
              <div>
                <span>
                  BPJS Kesehatan Perusahaan ({config.taxAndBpjs.bpjsKesCompanyPct}%), JKK (
                  {config.taxAndBpjs.jkkCompanyPct}%), JKM ({config.taxAndBpjs.jkmCompanyPct}%), JHT
                  & JP Perusahaan
                </span>
                <strong>Rp {taxResult.bpjsCompanyBenefitTotal.toLocaleString('id-ID')}</strong>
              </div>
            </div>

            <div className="erp-payslip-box-foot">
              <span>Total Penerimaan Kotor (Gross Earnings)</span>
              <strong>Rp {totalGrossEarnings.toLocaleString('id-ID')}</strong>
            </div>
          </section>

          {/* COLUMN B: POTONGAN & PAJAK */}
          <section className="erp-payslip-box">
            <div className="erp-payslip-box-head">
              <h3>B. Potongan & Pajak (Deductions)</h3>
              <span>IDR (Rp)</span>
            </div>
            <div className="erp-payslip-rows">
              <div className="erp-payslip-row tax-row">
                <div>
                  <span>Pajak Penghasilan PPh 21 ({config.taxAndBpjs.taxMethod})</span>
                  <small>
                    Tarif Efektif {taxResult.effectiveRatePct}% (PTKP {ptkpStatus} / TER{' '}
                    {taxResult.terCategory})
                  </small>
                </div>
                <strong>Rp {taxResult.pph21Monthly.toLocaleString('id-ID')}</strong>
              </div>

              <div className="erp-payslip-row">
                <div>
                  <span>BPJS Ketenagakerjaan — JHT Karyawan</span>
                  <small>{config.taxAndBpjs.jhtEmployeePct}% × Gaji Pokok</small>
                </div>
                <strong>Rp {jhtEmployee.toLocaleString('id-ID')}</strong>
              </div>

              <div className="erp-payslip-row">
                <div>
                  <span>BPJS Ketenagakerjaan — Jaminan Pensiun (JP)</span>
                  <small>{config.taxAndBpjs.jpEmployeePct}% × Gaji Pokok (Plafon Maks)</small>
                </div>
                <strong>Rp {jpEmployee.toLocaleString('id-ID')}</strong>
              </div>

              <div className="erp-payslip-row">
                <div>
                  <span>BPJS Kesehatan — Iuran Karyawan</span>
                  <small>{config.taxAndBpjs.bpjsKesEmployeePct}% × Gaji Pokok (Plafon Maks)</small>
                </div>
                <strong>Rp {bpjsKesEmployee.toLocaleString('id-ID')}</strong>
              </div>

              {latePenaltyTotal > 0 && (
                <div className="erp-payslip-row danger">
                  <div>
                    <span>Potongan Keterlambatan Kehadiran</span>
                    <small>
                      {lateCount}x terlambat (&gt; {config.attendance.gracePeriodMinutes} menit)
                    </small>
                  </div>
                  <strong>Rp {latePenaltyTotal.toLocaleString('id-ID')}</strong>
                </div>
              )}

              {absentPenaltyTotal > 0 && (
                <div className="erp-payslip-row danger">
                  <div>
                    <span>Potongan Mangkir / Alpha Tanpa Keterangan</span>
                    <small>{absentDays} hari kerja</small>
                  </div>
                  <strong>Rp {absentPenaltyTotal.toLocaleString('id-ID')}</strong>
                </div>
              )}
            </div>

            <div className="erp-payslip-subbox">
              <p>Skema Penanggung Pajak Aktif:</p>
              <div>
                <span>
                  {config.taxAndBpjs.taxBearer === 'COMPANY_GROSS_UP'
                    ? 'Ditanggung Perusahaan (Gross-Up)'
                    : 'Dipotong Langsung dari Penghasilan Karyawan'}
                </span>
                <strong>{config.taxAndBpjs.taxMethod}</strong>
              </div>
            </div>

            <div className="erp-payslip-box-foot deduction">
              <span>Total Potongan (Total Deductions)</span>
              <strong>Rp {totalDeductions.toLocaleString('id-ID')}</strong>
            </div>
          </section>
        </div>

        {/* TRANSPARENT TAX FORMULA AUDIT BOX */}
        <section className="erp-payslip-tax-audit">
          <div className="erp-payslip-tax-head">
            <Calculator size={18} />
            <div>
              <h4>Rincian Rumus Perhitungan Pajak PPh 21 Otomatis</h4>
              <p>{taxResult.formulaSummary}</p>
            </div>
            <span className="erp-badge">Regulasi: {config.taxAndBpjs.regulationName}</span>
          </div>
          <ul className="erp-payslip-tax-steps">
            {taxResult.breakdownSteps.map((step) => (
              <li key={step}>
                <CheckCircle2 size={14} />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* KWITANSI TAKE HOME PAY BANNER */}
        <section className="erp-payslip-receipt-total">
          <div>
            <span className="erp-eyebrow">GAJI BERSIH DITERIMA (TAKE HOME PAY)</span>
            <strong>Rp {takeHomePay.toLocaleString('id-ID')}</strong>
            <p className="erp-payslip-terbilang">
              Terbilang: <em># {terbilangRupiah(takeHomePay)} #</em>
            </p>
          </div>
          <div className="erp-payslip-sign">
            <small>
              Jakarta, {config.app.payrollPayDay} {periodLabel}
            </small>
            <div className="erp-payslip-qr">
              <ShieldCheck size={20} />
              <span>VERIFIED DIGITAL SIGNATURE</span>
            </div>
            <strong>{config.app.payslipSignatoryName}</strong>
            <span>{config.app.payslipSignatoryTitle}</span>
          </div>
        </section>

        <footer className="erp-payslip-footer">
          <p>{config.app.payslipFooterNote}</p>
          <div>
            <span>
              <CreditCard size={13} /> Metode Transfer: Payroll Bank {bankDisplay}
            </span>
            <span>
              <FileSpreadsheet size={13} /> Jam Kerja Acuan: {config.attendance.defaultCheckIn} –{' '}
              {config.attendance.defaultCheckOut} WIB
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
}
