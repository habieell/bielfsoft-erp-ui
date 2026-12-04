'use client';

import { useCallback, useEffect, useState } from 'react';
import axios from '@/utils/axios';

export type PTKPStatus = 'TK/0' | 'TK/1' | 'TK/2' | 'TK/3' | 'K/0' | 'K/1' | 'K/2' | 'K/3';
export type TerCategory = 'A' | 'B' | 'C';
export type TaxMethod = 'TER_PP58_2023' | 'PASAL_17_PROGRESIF' | 'CUSTOM_FORMULA';
export type TaxBearer = 'EMPLOYEE' | 'COMPANY_GROSS_UP';

export type TerBracket = {
  maxBruto: number; // Use 999999999999 for top bracket
  ratePct: number;
};

export type CompanyPolicyItem = {
  id: string;
  code: string;
  category: 'KEHADIRAN' | 'KONTRAK' | 'PAJAK_PAYROLL' | 'ETIKA_KERJA' | 'FASILITAS';
  title: string;
  summary: string;
  effectiveDate: string;
  active: boolean;
};

export type PnpEnterpriseConfig = {
  app: {
    appName: string;
    appTagline: string;
    companyLegalName: string;
    companyNPWP: string;
    companyAddress: string;
    payrollCutoffDay: number;
    payrollPayDay: number;
    payslipSignatoryName: string;
    payslipSignatoryTitle: string;
    payslipFooterNote: string;
  };
  attendance: {
    defaultCheckIn: string;
    defaultCheckOut: string;
    breakStart: string;
    breakEnd: string;
    gracePeriodMinutes: number;
    latePenaltyPerOccurrence: number;
    absentPenaltyPerDay: number;
    geofenceRadiusMeters: number;
    requireSelfie: boolean;
    requireGeoLocation: boolean;
    allowWfaForEngineering: boolean;
  };
  contract: {
    defaultPkwtMonths: number;
    probationMonths: number;
    contractExpiryNoticeDays: number;
    maxPkwtExtensionCount: number;
    leaveQuotaByLevel: {
      STAFF: number;
      SUPERVISOR: number;
      MANAGER: number;
      DIRECTOR: number;
      OWNER: number;
    };
    maxLeaveCarryOverDays: number;
    dinasDailyAllowanceByLevel: {
      STAFF: number;
      SUPERVISOR: number;
      MANAGER: number;
      DIRECTOR: number;
      OWNER: number;
    };
  };
  taxAndBpjs: {
    regulationName: string;
    taxMethod: TaxMethod;
    taxBearer: TaxBearer;
    defaultPtkpStatus: PTKPStatus;
    biayaJabatanPct: number;
    biayaJabatanMaxMonthly: number;
    // BPJS Employee Deduction (%)
    jhtEmployeePct: number;
    jpEmployeePct: number;
    bpjsKesEmployeePct: number;
    // BPJS Company Benefit (%)
    jhtCompanyPct: number;
    jpCompanyPct: number;
    jkkCompanyPct: number;
    jkmCompanyPct: number;
    bpjsKesCompanyPct: number;
    // Custom Formula PnP
    customFormulaExpression: string;
    customFormulaDescription: string;
    customFlatRatePct: number;
    customTaxFreeThresholdMonthly: number;
    // Editable TER Brackets (PP 58/2023)
    terBrackets: Record<TerCategory, TerBracket[]>;
  };
  policies: CompanyPolicyItem[];
};

export const PTKP_ANNUAL_MAP: Record<
  PTKPStatus,
  { label: string; ptkpAnnual: number; terCategory: TerCategory }
> = {
  'TK/0': { label: 'TK/0 — Tidak Kawin, 0 Tanggungan', ptkpAnnual: 54_000_000, terCategory: 'A' },
  'TK/1': { label: 'TK/1 — Tidak Kawin, 1 Tanggungan', ptkpAnnual: 58_500_000, terCategory: 'A' },
  'K/0': { label: 'K/0 — Kawin, 0 Tanggungan', ptkpAnnual: 58_500_000, terCategory: 'A' },
  'TK/2': { label: 'TK/2 — Tidak Kawin, 2 Tanggungan', ptkpAnnual: 63_000_000, terCategory: 'B' },
  'TK/3': { label: 'TK/3 — Tidak Kawin, 3 Tanggungan', ptkpAnnual: 67_500_000, terCategory: 'B' },
  'K/1': { label: 'K/1 — Kawin, 1 Tanggungan', ptkpAnnual: 63_000_000, terCategory: 'B' },
  'K/2': { label: 'K/2 — Kawin, 2 Tanggungan', ptkpAnnual: 67_500_000, terCategory: 'B' },
  'K/3': { label: 'K/3 — Kawin, 3 Tanggungan', ptkpAnnual: 72_000_000, terCategory: 'C' },
};

export const DEFAULT_PNP_CONFIG: PnpEnterpriseConfig = {
  app: {
    appName: 'Bielsoft ERP',
    appTagline: 'MODULAR ENTERPRISE OS',
    companyLegalName: 'PT Bielsoft Teknologi Nusantara',
    companyNPWP: '01.345.678.9-091.000',
    companyAddress: 'Menara Nusantara Lt. 28, Jl. Jend. Sudirman Kav. 52-53, SCBD, Jakarta Selatan',
    payrollCutoffDay: 25,
    payrollPayDay: 28,
    payslipSignatoryName: 'Ratna Sari Dewi, S.Psi., M.M.',
    payslipSignatoryTitle: 'VP of People & Culture (HRD)',
    payslipFooterNote:
      'Dokumen Slip Gaji (E-Payslip) ini diterbitkan secara elektronik oleh Bielsoft ERP Payroll Engine dan sah tanpa tanda tangan basah.',
  },
  attendance: {
    defaultCheckIn: '08:30',
    defaultCheckOut: '17:30',
    breakStart: '12:00',
    breakEnd: '13:00',
    gracePeriodMinutes: 15,
    latePenaltyPerOccurrence: 50_000,
    absentPenaltyPerDay: 150_000,
    geofenceRadiusMeters: 150,
    requireSelfie: true,
    requireGeoLocation: true,
    allowWfaForEngineering: true,
  },
  contract: {
    defaultPkwtMonths: 12,
    probationMonths: 3,
    contractExpiryNoticeDays: 30,
    maxPkwtExtensionCount: 2,
    leaveQuotaByLevel: {
      STAFF: 12,
      SUPERVISOR: 14,
      MANAGER: 15,
      DIRECTOR: 18,
      OWNER: 24,
    },
    maxLeaveCarryOverDays: 5,
    dinasDailyAllowanceByLevel: {
      STAFF: 350_000,
      SUPERVISOR: 500_000,
      MANAGER: 750_000,
      DIRECTOR: 1_250_000,
      OWNER: 2_000_000,
    },
  },
  taxAndBpjs: {
    regulationName: 'PP No. 58 Tahun 2023 & PMK No. 168 Tahun 2023 (TER PPh 21)',
    taxMethod: 'TER_PP58_2023',
    taxBearer: 'EMPLOYEE',
    defaultPtkpStatus: 'TK/0',
    biayaJabatanPct: 5.0,
    biayaJabatanMaxMonthly: 500_000,
    jhtEmployeePct: 2.0,
    jpEmployeePct: 1.0,
    bpjsKesEmployeePct: 1.0,
    jhtCompanyPct: 3.7,
    jpCompanyPct: 2.0,
    jkkCompanyPct: 0.24,
    jkmCompanyPct: 0.3,
    bpjsKesCompanyPct: 4.0,
    customFormulaExpression: 'Math.max(0, (bruto - customThreshold) * (customRatePct / 100))',
    customFormulaDescription:
      'Rumus PnP Dinamis: Pajak dihitung dari (Penghasilan Bruto dikurangi Batas Bebas Pajak Bulanan) dikalikan Tarif Efektif Custom.',
    customFlatRatePct: 5.0,
    customTaxFreeThresholdMonthly: 5_400_000,
    terBrackets: {
      A: [
        { maxBruto: 5_400_000, ratePct: 0 },
        { maxBruto: 5_650_000, ratePct: 0.25 },
        { maxBruto: 5_950_000, ratePct: 0.5 },
        { maxBruto: 6_300_000, ratePct: 0.75 },
        { maxBruto: 6_750_000, ratePct: 1.0 },
        { maxBruto: 7_500_000, ratePct: 1.25 },
        { maxBruto: 8_550_000, ratePct: 1.5 },
        { maxBruto: 9_650_000, ratePct: 1.75 },
        { maxBruto: 10_050_000, ratePct: 2.0 },
        { maxBruto: 10_700_000, ratePct: 2.5 },
        { maxBruto: 11_600_000, ratePct: 3.5 },
        { maxBruto: 12_600_000, ratePct: 4.0 },
        { maxBruto: 13_750_000, ratePct: 5.0 },
        { maxBruto: 15_100_000, ratePct: 6.0 },
        { maxBruto: 16_950_000, ratePct: 7.0 },
        { maxBruto: 19_750_000, ratePct: 8.0 },
        { maxBruto: 24_150_000, ratePct: 9.0 },
        { maxBruto: 26_450_000, ratePct: 10.0 },
        { maxBruto: 28_000_000, ratePct: 11.0 },
        { maxBruto: 30_050_000, ratePct: 12.0 },
        { maxBruto: 32_400_000, ratePct: 13.0 },
        { maxBruto: 35_400_000, ratePct: 14.0 },
        { maxBruto: 39_100_000, ratePct: 15.0 },
        { maxBruto: 43_850_000, ratePct: 16.0 },
        { maxBruto: 47_800_000, ratePct: 17.0 },
        { maxBruto: 51_400_000, ratePct: 18.0 },
        { maxBruto: 56_300_000, ratePct: 19.0 },
        { maxBruto: 62_200_000, ratePct: 20.0 },
        { maxBruto: 68_600_000, ratePct: 21.0 },
        { maxBruto: 77_500_000, ratePct: 22.0 },
        { maxBruto: 89_000_000, ratePct: 23.0 },
        { maxBruto: 103_000_000, ratePct: 24.0 },
        { maxBruto: 125_000_000, ratePct: 25.0 },
        { maxBruto: 157_000_000, ratePct: 26.0 },
        { maxBruto: 206_000_000, ratePct: 27.0 },
        { maxBruto: 337_000_000, ratePct: 28.0 },
        { maxBruto: 454_000_000, ratePct: 29.0 },
        { maxBruto: 550_000_000, ratePct: 30.0 },
        { maxBruto: 999_999_999_999, ratePct: 34.0 },
      ],
      B: [
        { maxBruto: 6_200_000, ratePct: 0 },
        { maxBruto: 6_500_000, ratePct: 0.25 },
        { maxBruto: 6_850_000, ratePct: 0.5 },
        { maxBruto: 7_300_000, ratePct: 0.75 },
        { maxBruto: 9_200_000, ratePct: 1.0 },
        { maxBruto: 10_750_000, ratePct: 1.5 },
        { maxBruto: 11_250_000, ratePct: 2.0 },
        { maxBruto: 11_600_000, ratePct: 2.5 },
        { maxBruto: 12_600_000, ratePct: 3.0 },
        { maxBruto: 13_600_000, ratePct: 4.0 },
        { maxBruto: 14_950_000, ratePct: 5.0 },
        { maxBruto: 16_400_000, ratePct: 6.0 },
        { maxBruto: 18_450_000, ratePct: 7.0 },
        { maxBruto: 21_850_000, ratePct: 8.0 },
        { maxBruto: 26_000_000, ratePct: 9.0 },
        { maxBruto: 27_700_000, ratePct: 10.0 },
        { maxBruto: 29_350_000, ratePct: 11.0 },
        { maxBruto: 31_450_000, ratePct: 12.0 },
        { maxBruto: 33_950_000, ratePct: 13.0 },
        { maxBruto: 37_100_000, ratePct: 14.0 },
        { maxBruto: 41_100_000, ratePct: 15.0 },
        { maxBruto: 45_800_000, ratePct: 16.0 },
        { maxBruto: 49_500_000, ratePct: 17.0 },
        { maxBruto: 53_800_000, ratePct: 18.0 },
        { maxBruto: 58_500_000, ratePct: 19.0 },
        { maxBruto: 64_000_000, ratePct: 20.0 },
        { maxBruto: 71_000_000, ratePct: 21.0 },
        { maxBruto: 80_000_000, ratePct: 22.0 },
        { maxBruto: 93_000_000, ratePct: 23.0 },
        { maxBruto: 109_000_000, ratePct: 24.0 },
        { maxBruto: 129_000_000, ratePct: 25.0 },
        { maxBruto: 163_000_000, ratePct: 26.0 },
        { maxBruto: 211_000_000, ratePct: 27.0 },
        { maxBruto: 374_000_000, ratePct: 28.0 },
        { maxBruto: 459_000_000, ratePct: 29.0 },
        { maxBruto: 555_000_000, ratePct: 30.0 },
        { maxBruto: 999_999_999_999, ratePct: 34.0 },
      ],
      C: [
        { maxBruto: 6_600_000, ratePct: 0 },
        { maxBruto: 6_950_000, ratePct: 0.25 },
        { maxBruto: 7_350_000, ratePct: 0.5 },
        { maxBruto: 7_800_000, ratePct: 0.75 },
        { maxBruto: 8_850_000, ratePct: 1.0 },
        { maxBruto: 9_800_000, ratePct: 1.25 },
        { maxBruto: 10_950_000, ratePct: 1.5 },
        { maxBruto: 11_200_000, ratePct: 1.75 },
        { maxBruto: 12_050_000, ratePct: 2.0 },
        { maxBruto: 12_950_000, ratePct: 3.0 },
        { maxBruto: 14_150_000, ratePct: 4.0 },
        { maxBruto: 15_550_000, ratePct: 5.0 },
        { maxBruto: 17_050_000, ratePct: 6.0 },
        { maxBruto: 19_500_000, ratePct: 7.0 },
        { maxBruto: 22_700_000, ratePct: 8.0 },
        { maxBruto: 26_600_000, ratePct: 9.0 },
        { maxBruto: 28_100_000, ratePct: 10.0 },
        { maxBruto: 30_100_000, ratePct: 11.0 },
        { maxBruto: 32_600_000, ratePct: 12.0 },
        { maxBruto: 35_400_000, ratePct: 13.0 },
        { maxBruto: 38_900_000, ratePct: 14.0 },
        { maxBruto: 43_000_000, ratePct: 15.0 },
        { maxBruto: 47_400_000, ratePct: 16.0 },
        { maxBruto: 51_200_000, ratePct: 17.0 },
        { maxBruto: 55_800_000, ratePct: 18.0 },
        { maxBruto: 60_400_000, ratePct: 19.0 },
        { maxBruto: 66_700_000, ratePct: 20.0 },
        { maxBruto: 74_500_000, ratePct: 21.0 },
        { maxBruto: 83_200_000, ratePct: 22.0 },
        { maxBruto: 95_600_000, ratePct: 23.0 },
        { maxBruto: 110_000_000, ratePct: 24.0 },
        { maxBruto: 134_000_000, ratePct: 25.0 },
        { maxBruto: 169_000_000, ratePct: 26.0 },
        { maxBruto: 221_000_000, ratePct: 27.0 },
        { maxBruto: 390_000_000, ratePct: 28.0 },
        { maxBruto: 463_000_000, ratePct: 29.0 },
        { maxBruto: 561_000_000, ratePct: 30.0 },
        { maxBruto: 999_999_999_999, ratePct: 34.0 },
      ],
    },
  },
  policies: [
    {
      id: 'pol-1',
      code: 'POL-HR-001',
      category: 'KEHADIRAN',
      title: 'Kebijakan Jam Kerja, Toleransi Keterlambatan & WFA Hybrid',
      summary:
        'Jam operasional kantor pukul 08:30–17:30 WIB dengan toleransi keterlambatan 15 menit. Wajib verifikasi foto selfie dan titik koordinat GPS kantor saat Clock-In dan Clock-Out.',
      effectiveDate: '2026-01-01',
      active: true,
    },
    {
      id: 'pol-2',
      code: 'POL-FIN-002',
      category: 'PAJAK_PAYROLL',
      title: 'Perhitungan Pajak PPh 21 Tarif Efektif Rata-rata (TER PP 58/2023)',
      summary:
        'Pemotongan PPh 21 masa bulanan (Januari–November) mengacu pada PP No. 58 Tahun 2023 dan PMK 168/2023 berdasarkan kategori PTKP (TER A, B, C) ditambah komponen JKK, JKM, dan BPJS Kesehatan Perusahaan.',
      effectiveDate: '2026-01-01',
      active: true,
    },
    {
      id: 'pol-3',
      code: 'POL-HR-003',
      category: 'KONTRAK',
      title: 'Masa Kontrak PKWT, Evaluasi Probation & Kuota Cuti Berjenjang',
      summary:
        'Masa evaluasi probation ditetapkan selama 3 bulan. Pemberitahuan perpanjangan atau pengakhiran PKWT wajib disampaikan minimal H-30 sebelum tanggal berakhir kontrak.',
      effectiveDate: '2026-01-01',
      active: true,
    },
    {
      id: 'pol-4',
      code: 'POL-OPS-004',
      category: 'FASILITAS',
      title: 'Plafon Perjalanan Dinas, Realisasi Uang Muka & Aset Perusahaan',
      summary:
        'Pertanggungjawaban realisasi perjalanan dinas wajib dilampirkan maksimal 5 hari kerja setelah kepulangan. Seluruh aset inventaris IT tercatat pada berita acara serah terima.',
      effectiveDate: '2026-01-01',
      active: true,
    },
  ],
};

const STORAGE_KEY = 'jkerp_pnp_config_v1';
const EVENT_NAME = 'jkerp-pnp-config-updated';

export function loadPnpConfig(): PnpEnterpriseConfig {
  if (typeof window === 'undefined') return DEFAULT_PNP_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PNP_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      app: { ...DEFAULT_PNP_CONFIG.app, ...(parsed.app || {}) },
      attendance: { ...DEFAULT_PNP_CONFIG.attendance, ...(parsed.attendance || {}) },
      contract: {
        ...DEFAULT_PNP_CONFIG.contract,
        ...(parsed.contract || {}),
        leaveQuotaByLevel: {
          ...DEFAULT_PNP_CONFIG.contract.leaveQuotaByLevel,
          ...(parsed.contract?.leaveQuotaByLevel || {}),
        },
        dinasDailyAllowanceByLevel: {
          ...DEFAULT_PNP_CONFIG.contract.dinasDailyAllowanceByLevel,
          ...(parsed.contract?.dinasDailyAllowanceByLevel || {}),
        },
      },
      taxAndBpjs: {
        ...DEFAULT_PNP_CONFIG.taxAndBpjs,
        ...(parsed.taxAndBpjs || {}),
        terBrackets: {
          ...DEFAULT_PNP_CONFIG.taxAndBpjs.terBrackets,
          ...(parsed.taxAndBpjs?.terBrackets || {}),
        },
      },
      policies: Array.isArray(parsed.policies) ? parsed.policies : DEFAULT_PNP_CONFIG.policies,
    };
  } catch {
    return DEFAULT_PNP_CONFIG;
  }
}

export function savePnpConfig(next: PnpEnterpriseConfig) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVENT_NAME));

  // Best-effort sync of core BPJS/Tax rates to PostgreSQL (sc_payroll.pnp_settings)
  void axios
    .put('v1/payroll-reconciliation/pnp-settings', {
      company_code: 'DEFAULT',
      bpjs_kes_company_pct: next.taxAndBpjs.bpjsKesCompanyPct ?? 4.0,
      bpjs_kes_employee_pct: next.taxAndBpjs.bpjsKesEmployeePct ?? 1.0,
      bpjs_jht_company_pct: next.taxAndBpjs.jhtCompanyPct ?? 3.7,
      bpjs_jht_employee_pct: next.taxAndBpjs.jhtEmployeePct ?? 2.0,
      bpjs_jp_company_pct: next.taxAndBpjs.jpCompanyPct ?? 2.0,
      bpjs_jp_employee_pct: next.taxAndBpjs.jpEmployeePct ?? 1.0,
      pph21_method: next.taxAndBpjs.taxMethod === 'TER_PP58_2023' ? 'TER_2024' : 'PROGRESSIVE',
      pph23_service_pct: 2.0,
      default_cost_center: 'HQ-GENERAL',
    })
    .catch(() => {
      // Non-blocking when user is not Admin/HR or offline
    });
}

export function resetPnpConfig(): PnpEnterpriseConfig {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }
  return DEFAULT_PNP_CONFIG;
}

export function usePnpConfig() {
  const [config, setConfig] = useState<PnpEnterpriseConfig>(DEFAULT_PNP_CONFIG);

  useEffect(() => {
    setConfig(loadPnpConfig());
    const onSync = () => setConfig(loadPnpConfig());
    window.addEventListener(EVENT_NAME, onSync);
    window.addEventListener('storage', onSync);

    // Hydrate persisted BPJS/Tax rates from PostgreSQL (sc_payroll.pnp_settings)
    let active = true;
    axios
      .get('v1/payroll-reconciliation/pnp-settings')
      .then((res) => {
        if (!active) return;
        const row = res?.data?.data;
        if (!row) return;
        setConfig((prev) => {
          const merged: PnpEnterpriseConfig = {
            ...prev,
            taxAndBpjs: {
              ...prev.taxAndBpjs,
              bpjsKesCompanyPct: Number(
                row.bpjs_kes_company_pct ?? prev.taxAndBpjs.bpjsKesCompanyPct
              ),
              bpjsKesEmployeePct: Number(
                row.bpjs_kes_employee_pct ?? prev.taxAndBpjs.bpjsKesEmployeePct
              ),
              jhtCompanyPct: Number(row.bpjs_jht_company_pct ?? prev.taxAndBpjs.jhtCompanyPct),
              jhtEmployeePct: Number(row.bpjs_jht_employee_pct ?? prev.taxAndBpjs.jhtEmployeePct),
              jpCompanyPct: Number(row.bpjs_jp_company_pct ?? prev.taxAndBpjs.jpCompanyPct),
              jpEmployeePct: Number(row.bpjs_jp_employee_pct ?? prev.taxAndBpjs.jpEmployeePct),
              taxMethod:
                row.pph21_method === 'PROGRESSIVE' ? 'PASAL_17_PROGRESIF' : 'TER_PP58_2023',
            },
          };
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => {
        // Fallback to localStorage when unauthenticated or offline
      });

    return () => {
      active = false;
      window.removeEventListener(EVENT_NAME, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const updateConfig = useCallback(
    (updater: (prev: PnpEnterpriseConfig) => PnpEnterpriseConfig) => {
      const current = loadPnpConfig();
      const updated = updater(current);
      savePnpConfig(updated);
      setConfig(updated);
    },
    []
  );

  const resetConfig = useCallback(() => {
    const fresh = resetPnpConfig();
    setConfig(fresh);
  }, []);

  return { config, updateConfig, resetConfig };
}

export type TaxCalculationResult = {
  ptkpStatus: PTKPStatus;
  terCategory: TerCategory;
  ptkpAnnual: number;
  brutoMonthly: number;
  taxableBrutoForTer: number;
  biayaJabatanMonthly: number;
  bpjsEmployeeDeductionTotal: number;
  bpjsCompanyBenefitTotal: number;
  effectiveRatePct: number;
  pph21Monthly: number;
  taxAllowanceGrossUp: number;
  formulaSummary: string;
  breakdownSteps: string[];
};

export function calculatePph21AndBpjs(params: {
  gajiPokok: number;
  totalAllowances: number;
  bonusOrOvertime?: number;
  ptkpStatus: PTKPStatus;
  config: PnpEnterpriseConfig;
}): TaxCalculationResult {
  const { gajiPokok, totalAllowances, bonusOrOvertime = 0, ptkpStatus, config } = params;
  const taxCfg = config.taxAndBpjs;
  const ptkpMeta = PTKP_ANNUAL_MAP[ptkpStatus] || PTKP_ANNUAL_MAP['TK/0'];
  const terCategory = ptkpMeta.terCategory;

  const cashEarnings = Math.max(0, gajiPokok + totalAllowances + bonusOrOvertime);

  // BPJS Company Benefits (JKK, JKM, BPJS Kes Company are objects of PPh 21 Bruto per PMK 168/2023)
  const jkkCompany = Math.round((gajiPokok * taxCfg.jkkCompanyPct) / 100);
  const jkmCompany = Math.round((gajiPokok * taxCfg.jkmCompanyPct) / 100);
  const bpjsKesCompany = Math.round(
    (Math.min(gajiPokok, 12_000_000) * taxCfg.bpjsKesCompanyPct) / 100
  );
  const jhtCompany = Math.round((gajiPokok * taxCfg.jhtCompanyPct) / 100);
  const jpCompany = Math.round((Math.min(gajiPokok, 10_042_300) * taxCfg.jpCompanyPct) / 100);

  const bpjsCompanyBenefitTotal = jkkCompany + jkmCompany + bpjsKesCompany + jhtCompany + jpCompany;

  // Taxable Bruto per PP 58/2023 includes Cash Earnings + JKK + JKM + BPJS Kes Company
  const taxableBrutoForTer = cashEarnings + jkkCompany + jkmCompany + bpjsKesCompany;

  // BPJS Employee Deductions
  const jhtEmployee = Math.round((gajiPokok * taxCfg.jhtEmployeePct) / 100);
  const jpEmployee = Math.round((Math.min(gajiPokok, 10_042_300) * taxCfg.jpEmployeePct) / 100);
  const bpjsKesEmployee = Math.round(
    (Math.min(gajiPokok, 12_000_000) * taxCfg.bpjsKesEmployeePct) / 100
  );
  const bpjsEmployeeDeductionTotal = jhtEmployee + jpEmployee + bpjsKesEmployee;

  // Biaya Jabatan
  const biayaJabatanMonthly = Math.min(
    Math.round((taxableBrutoForTer * taxCfg.biayaJabatanPct) / 100),
    taxCfg.biayaJabatanMaxMonthly
  );

  let pph21Monthly = 0;
  let effectiveRatePct = 0;
  let formulaSummary = '';
  const breakdownSteps: string[] = [];

  if (taxCfg.taxMethod === 'TER_PP58_2023') {
    const brackets =
      taxCfg.terBrackets[terCategory] || DEFAULT_PNP_CONFIG.taxAndBpjs.terBrackets[terCategory];
    const matched =
      brackets.find((b) => taxableBrutoForTer <= b.maxBruto) || brackets[brackets.length - 1];
    effectiveRatePct = matched ? matched.ratePct : 0;
    pph21Monthly = Math.round((taxableBrutoForTer * effectiveRatePct) / 100);
    formulaSummary = `TER Kategori ${terCategory} (${ptkpStatus}) • Tarif ${effectiveRatePct}% × Bruto Pajak Rp ${taxableBrutoForTer.toLocaleString('id-ID')}`;
    breakdownSteps.push(
      `Penghasilan Tunai (Gaji Pokok + Tunjangan + Bonus): Rp ${cashEarnings.toLocaleString('id-ID')}`,
      `Premi JKK (${taxCfg.jkkCompanyPct}%), JKM (${taxCfg.jkmCompanyPct}%), BPJS Kes Perusahaan (${taxCfg.bpjsKesCompanyPct}%): Rp ${(jkkCompany + jkmCompany + bpjsKesCompany).toLocaleString('id-ID')}`,
      `Dasar Pengenaan Pajak (Bruto TER): Rp ${taxableBrutoForTer.toLocaleString('id-ID')}`,
      `Status PTKP ${ptkpStatus} masuk dalam Kategori TER ${terCategory} dengan tarif efektif ${effectiveRatePct}%`,
      `PPh 21 Bulanan = ${effectiveRatePct}% × Rp ${taxableBrutoForTer.toLocaleString('id-ID')} = Rp ${pph21Monthly.toLocaleString('id-ID')}`
    );
  } else if (taxCfg.taxMethod === 'PASAL_17_PROGRESIF') {
    const netMonthly = Math.max(
      0,
      taxableBrutoForTer - biayaJabatanMonthly - jhtEmployee - jpEmployee
    );
    const netAnnual = netMonthly * 12;
    const pkpAnnual = Math.max(0, Math.floor((netAnnual - ptkpMeta.ptkpAnnual) / 1000) * 1000);

    let annualTax = 0;
    let remaining = pkpAnnual;
    const layers = [
      { limit: 60_000_000, rate: 0.05 },
      { limit: 190_000_000, rate: 0.15 }, // 60M - 250M
      { limit: 250_000_000, rate: 0.25 }, // 250M - 500M
      { limit: 4_500_000_000, rate: 0.3 }, // 500M - 5B
      { limit: Infinity, rate: 0.35 },
    ];
    for (const layer of layers) {
      if (remaining <= 0) break;
      const slice = Math.min(remaining, layer.limit);
      annualTax += slice * layer.rate;
      remaining -= slice;
    }
    pph21Monthly = Math.round(annualTax / 12);
    effectiveRatePct =
      taxableBrutoForTer > 0 ? Number(((pph21Monthly / taxableBrutoForTer) * 100).toFixed(2)) : 0;
    formulaSummary = `Pasal 17 UU HPP Progresif • PKP Tahunan Rp ${pkpAnnual.toLocaleString('id-ID')} ÷ 12 bulan`;
    breakdownSteps.push(
      `Bruto Bulanan: Rp ${taxableBrutoForTer.toLocaleString('id-ID')}`,
      `Pengurang: Biaya Jabatan Rp ${biayaJabatanMonthly.toLocaleString('id-ID')} + JHT/JP Karyawan Rp ${(jhtEmployee + jpEmployee).toLocaleString('id-ID')}`,
      `Netto Disetahunkan: Rp ${netAnnual.toLocaleString('id-ID')} dikurangi PTKP (${ptkpStatus}) Rp ${ptkpMeta.ptkpAnnual.toLocaleString('id-ID')}`,
      `PKP Setahun: Rp ${pkpAnnual.toLocaleString('id-ID')} → PPh 21 Setahun: Rp ${Math.round(annualTax).toLocaleString('id-ID')}`,
      `PPh 21 Bulanan = Rp ${pph21Monthly.toLocaleString('id-ID')} (Efektif ${effectiveRatePct}%)`
    );
  } else {
    // CUSTOM_FORMULA (PnP Dynamic Formula Evaluator)
    const ptkpMonthly = Math.round(ptkpMeta.ptkpAnnual / 12);
    try {
      const fn = new Function(
        'bruto',
        'gajiPokok',
        'tunjangan',
        'ptkpBulanan',
        'biayaJabatan',
        'bpjsKaryawan',
        'customRatePct',
        'customThreshold',
        `return Number(${taxCfg.customFormulaExpression || '0'});`
      );
      const rawResult = fn(
        taxableBrutoForTer,
        gajiPokok,
        totalAllowances + bonusOrOvertime,
        ptkpMonthly,
        biayaJabatanMonthly,
        bpjsEmployeeDeductionTotal,
        taxCfg.customFlatRatePct,
        taxCfg.customTaxFreeThresholdMonthly
      );
      pph21Monthly = Number.isFinite(rawResult) ? Math.max(0, Math.round(rawResult)) : 0;
    } catch {
      pph21Monthly = Math.max(
        0,
        Math.round(
          ((taxableBrutoForTer - taxCfg.customTaxFreeThresholdMonthly) * taxCfg.customFlatRatePct) /
            100
        )
      );
    }
    effectiveRatePct =
      taxableBrutoForTer > 0 ? Number(((pph21Monthly / taxableBrutoForTer) * 100).toFixed(2)) : 0;
    formulaSummary = `Rumus Custom PnP: ${taxCfg.customFormulaExpression}`;
    breakdownSteps.push(
      `Mode Rumus Custom PnP Aktif: ${taxCfg.customFormulaExpression}`,
      `Bruto: Rp ${taxableBrutoForTer.toLocaleString('id-ID')} | Threshold: Rp ${taxCfg.customTaxFreeThresholdMonthly.toLocaleString('id-ID')} | Rate: ${taxCfg.customFlatRatePct}%`,
      `Hasil Perhitungan Pajak PPh 21: Rp ${pph21Monthly.toLocaleString('id-ID')} (Efektif ${effectiveRatePct}%)`
    );
  }

  const taxAllowanceGrossUp = taxCfg.taxBearer === 'COMPANY_GROSS_UP' ? pph21Monthly : 0;

  return {
    ptkpStatus,
    terCategory,
    ptkpAnnual: ptkpMeta.ptkpAnnual,
    brutoMonthly: cashEarnings,
    taxableBrutoForTer,
    biayaJabatanMonthly,
    bpjsEmployeeDeductionTotal,
    bpjsCompanyBenefitTotal,
    effectiveRatePct,
    pph21Monthly,
    taxAllowanceGrossUp,
    formulaSummary,
    breakdownSteps,
  };
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangInt(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangInt(num - 10)} Belas`.trim();
  if (num < 100)
    return `${terbilangInt(Math.floor(num / 10))} Puluh ${terbilangInt(num % 10)}`.trim();
  if (num < 200) return `Seratus ${terbilangInt(num - 100)}`.trim();
  if (num < 1000)
    return `${terbilangInt(Math.floor(num / 100))} Ratus ${terbilangInt(num % 100)}`.trim();
  if (num < 2000) return `Seribu ${terbilangInt(num - 1000)}`.trim();
  if (num < 1_000_000)
    return `${terbilangInt(Math.floor(num / 1000))} Ribu ${terbilangInt(num % 1000)}`.trim();
  if (num < 1_000_000_000)
    return `${terbilangInt(Math.floor(num / 1_000_000))} Juta ${terbilangInt(num % 1_000_000)}`.trim();
  if (num < 1_000_000_000_000)
    return `${terbilangInt(Math.floor(num / 1_000_000_000))} Miliar ${terbilangInt(num % 1_000_000_000)}`.trim();
  return `${num.toLocaleString('id-ID')}`;
}

export function terbilangRupiah(amount: number): string {
  if (!amount || amount <= 0) return 'Nol Rupiah';
  return `${terbilangInt(amount).replace(/\s+/g, ' ').trim()} Rupiah`;
}
