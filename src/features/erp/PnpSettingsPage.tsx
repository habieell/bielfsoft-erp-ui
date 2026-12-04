'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  FileCheck2,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import { PageTitle } from './components';
import {
  type CompanyPolicyItem,
  PTKP_ANNUAL_MAP,
  type PTKPStatus,
  type TaxBearer,
  type TaxMethod,
  type TerCategory,
  calculatePph21AndBpjs,
  usePnpConfig,
} from './pnpConfig';

type PnpTab = 'tax' | 'attendance' | 'contract' | 'company';

export default function PnpSettingsPage() {
  const { role, positionLevel, isAdmin, isHR, isFinance } = usePermissionContext();
  const { config, updateConfig, resetConfig } = usePnpConfig();

  const canEdit = isAdmin || isHR || isFinance;

  const [tab, setTab] = useState<PnpTab>('tax');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Simulator state inside Tax PnP tab
  const [simGajiPokok, setSimGajiPokok] = useState(15_000_000);
  const [simTunjangan, setSimTunjangan] = useState(4_500_000);
  const [simPtkp, setSimPtkp] = useState<PTKPStatus>('K/1');
  const [activeTerCat, setActiveTerCat] = useState<TerCategory>('A');

  // New policy form state
  const [newPolCode, setNewPolCode] = useState('POL-HR-005');
  const [newPolCategory, setNewPolCategory] = useState<CompanyPolicyItem['category']>('KEHADIRAN');
  const [newPolTitle, setNewPolTitle] = useState('');
  const [newPolSummary, setNewPolSummary] = useState('');

  const notifySaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 3500);
  };

  const simResult = calculatePph21AndBpjs({
    gajiPokok: simGajiPokok,
    totalAllowances: simTunjangan,
    ptkpStatus: simPtkp,
    config,
  });

  const handleAddPolicy = () => {
    if (!newPolTitle.trim() || !newPolSummary.trim()) return;
    updateConfig((prev) => ({
      ...prev,
      policies: [
        {
          id: `pol-${Date.now()}`,
          code: newPolCode.trim() || 'POL-NEW',
          category: newPolCategory,
          title: newPolTitle.trim(),
          summary: newPolSummary.trim(),
          effectiveDate: new Date().toISOString().slice(0, 10),
          active: true,
        },
        ...prev.policies,
      ],
    }));
    setNewPolTitle('');
    setNewPolSummary('');
    notifySaved('Kebijakan perusahaan baru berhasil ditambahkan secara Plug-and-Play.');
  };

  return (
    <div className="erp-page">
      <PageTitle
        eyebrow="PLUG-AND-PLAY (PnP) ENTERPRISE ENGINE"
        title="Pusat Kebijakan, Rumus Pajak & Parameter Aplikasi"
        description={
          canEdit
            ? 'Mode Administrator Aktif: Ubah rumus pajak PPh 21, jam masuk, masa kontrak, kuota cuti, dan kebijakan perusahaan secara langsung tanpa mengubah kode.'
            : `Mode Transparansi (${role} • ${positionLevel}): Lihat kebijakan perusahaan, jam kerja, masa kontrak, dan regulasi pajak yang berlaku.`
        }
        action={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="erp-button secondary" href="/workspace/payroll">
              <Calculator size={16} />
              Lihat Slip Gaji & Simulasi
            </Link>
            {canEdit && (
              <button
                type="button"
                className="erp-button secondary"
                onClick={() => {
                  resetConfig();
                  notifySaved('Seluruh parameter PnP dikembalikan ke standar default.');
                }}
              >
                <RotateCcw size={16} />
                Reset Default PnP
              </button>
            )}
          </div>
        }
      />

      {savedBanner && (
        <div className="erp-pnp-toast" role="status">
          <CheckCircle2 size={18} />
          <span>{savedBanner}</span>
        </div>
      )}

      {!canEdit && (
        <div className="erp-pnp-readonly-banner">
          <ShieldAlert size={18} />
          <div>
            <strong>Akses Baca-Saja (Read-Only Policy View)</strong>
            <p>
              Hanya pengguna dengan peran <strong>ADMIN</strong>, <strong>OWNER</strong>,{' '}
              <strong>HR</strong>, atau <strong>FINANCE</strong> yang dapat mengubah parameter
              Plug-and-Play aplikasi.
            </p>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="erp-panel">
        <div className="erp-tabs" role="tablist">
          <button
            type="button"
            className={tab === 'tax' ? 'active' : ''}
            onClick={() => setTab('tax')}
          >
            <Calculator size={16} />
            Rumus Pajak PPh 21 & BPJS
          </button>
          <button
            type="button"
            className={tab === 'attendance' ? 'active' : ''}
            onClick={() => setTab('attendance')}
          >
            <Clock size={16} />
            Jam Masuk & Kehadiran
          </button>
          <button
            type="button"
            className={tab === 'contract' ? 'active' : ''}
            onClick={() => setTab('contract')}
          >
            <FileCheck2 size={16} />
            Masa Kontrak, Cuti & Dinas
          </button>
          <button
            type="button"
            className={tab === 'company' ? 'active' : ''}
            onClick={() => setTab('company')}
          >
            <BookOpen size={16} />
            Kebijakan & Identitas Apps
          </button>
        </div>

        {/* TAB 1: TAX & BPJS FORMULA ENGINE */}
        {tab === 'tax' && (
          <div className="erp-pnp-body">
            <div className="erp-pnp-grid">
              <div className="erp-pnp-card">
                <h3>1. Metode Perhitungan Pajak PPh 21 & Skema Pemotongan</h3>
                <p>
                  Pilih standar regulasi pajak pemerintah terbaru atau masukkan rumus kustom baru
                  secara langsung.
                </p>

                <div className="erp-field">
                  <label>Nama Regulasi Acuan (Tampil di Slip Gaji)</label>
                  <input
                    disabled={!canEdit}
                    value={config.taxAndBpjs.regulationName}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        taxAndBpjs: { ...prev.taxAndBpjs, regulationName: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Metode Rumus PPh 21 Aktif</label>
                    <select
                      disabled={!canEdit}
                      value={config.taxAndBpjs.taxMethod}
                      onChange={(e) => {
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            taxMethod: e.target.value as TaxMethod,
                          },
                        }));
                        notifySaved('Metode perhitungan pajak PPh 21 diperbarui.');
                      }}
                    >
                      <option value="TER_PP58_2023">
                        TER Terbaru — PP No. 58/2023 & PMK 168/2023 (Otomatis)
                      </option>
                      <option value="PASAL_17_PROGRESIF">
                        Pasal 17 UU HPP Progresif (5% s/d 35% Tahunan)
                      </option>
                      <option value="CUSTOM_FORMULA">
                        Rumus Pajak Baru / Custom Formula (Plug & Play)
                      </option>
                    </select>
                  </div>

                  <div className="erp-field">
                    <label>Penanggung Beban Pajak (Tax Bearer)</label>
                    <select
                      disabled={!canEdit}
                      value={config.taxAndBpjs.taxBearer}
                      onChange={(e) => {
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            taxBearer: e.target.value as TaxBearer,
                          },
                        }));
                        notifySaved('Skema penanggung pajak diperbarui.');
                      }}
                    >
                      <option value="EMPLOYEE">Potong Gaji Karyawan (Gross Method)</option>
                      <option value="COMPANY_GROSS_UP">
                        Ditanggung Perusahaan / Tunjangan Pajak (Gross-Up)
                      </option>
                    </select>
                  </div>
                </div>

                {/* CUSTOM FORMULA BUILDER */}
                <div className="erp-pnp-formula-box">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <strong>Editor Rumus Pajak Baru (Dynamic Formula PnP)</strong>
                    <span className="erp-badge erp-badge-wrap">
                      Variabel: bruto, gajiPokok, tunjangan, ptkpBulanan, biayaJabatan,
                      bpjsKaryawan, customRatePct, customThreshold
                    </span>
                  </div>
                  <div className="erp-field" style={{ marginTop: 10 }}>
                    <label>Ekspresi Rumus JavaScript / Matematika Pajak Bulanan</label>
                    <input
                      disabled={!canEdit}
                      value={config.taxAndBpjs.customFormulaExpression}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            customFormulaExpression: e.target.value,
                          },
                        }))
                      }
                      placeholder="Math.max(0, (bruto - customThreshold) * (customRatePct / 100))"
                    />
                  </div>
                  <div className="erp-form-columns">
                    <div className="erp-field">
                      <label>Tarif Pajak Custom (`customRatePct` %)</label>
                      <input
                        type="number"
                        step="0.25"
                        disabled={!canEdit}
                        value={config.taxAndBpjs.customFlatRatePct}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            taxAndBpjs: {
                              ...prev.taxAndBpjs,
                              customFlatRatePct: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="erp-field">
                      <label>Batas Bebas Pajak Bulanan (`customThreshold` Rp)</label>
                      <input
                        type="number"
                        step="100000"
                        disabled={!canEdit}
                        value={config.taxAndBpjs.customTaxFreeThresholdMonthly}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            taxAndBpjs: {
                              ...prev.taxAndBpjs,
                              customTaxFreeThresholdMonthly: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <h3 style={{ marginTop: 22 }}>2. Parameter Tarif BPJS & Biaya Jabatan (%)</h3>
                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>JHT Karyawan (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.jhtEmployeePct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            jhtEmployeePct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Jaminan Pensiun / JP Karyawan (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.jpEmployeePct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            jpEmployeePct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>BPJS Kesehatan Karyawan (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.bpjsKesEmployeePct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            bpjsKesEmployeePct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>BPJS Kesehatan Perusahaan (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.bpjsKesCompanyPct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            bpjsKesCompanyPct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>JKK Perusahaan (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.jkkCompanyPct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            jkkCompanyPct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>JKM Perusahaan (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!canEdit}
                      value={config.taxAndBpjs.jkmCompanyPct}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          taxAndBpjs: {
                            ...prev.taxAndBpjs,
                            jkmCompanyPct: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* LIVE TAX SIMULATOR + TER TABLE EDITOR */}
              <div className="erp-pnp-card">
                <h3>3. Simulator Langsung Rumus Pajak & Tabel TER PP 58/2023</h3>
                <p>
                  Uji perubahan rumus pajak Anda secara real-time sebelum diterapkan ke seluruh slip
                  gaji.
                </p>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Simulasi Gaji Pokok (Rp)</label>
                    <input
                      type="number"
                      step="500000"
                      value={simGajiPokok}
                      onChange={(e) => setSimGajiPokok(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="erp-field">
                    <label>Simulasi Tunjangan (Rp)</label>
                    <input
                      type="number"
                      step="250000"
                      value={simTunjangan}
                      onChange={(e) => setSimTunjangan(Number(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label>Status PTKP Simulasi</label>
                  <select
                    value={simPtkp}
                    onChange={(e) => setSimPtkp(e.target.value as PTKPStatus)}
                  >
                    {(Object.keys(PTKP_ANNUAL_MAP) as PTKPStatus[]).map((k) => (
                      <option key={k} value={k}>
                        {PTKP_ANNUAL_MAP[k].label} (TER {PTKP_ANNUAL_MAP[k].terCategory})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="erp-pnp-sim-result">
                  <div>
                    <span>Bruto Objek Pajak</span>
                    <strong>Rp {simResult.taxableBrutoForTer.toLocaleString('id-ID')}</strong>
                  </div>
                  <div>
                    <span>Tarif Efektif</span>
                    <strong>{simResult.effectiveRatePct}%</strong>
                  </div>
                  <div>
                    <span>PPh 21 Bulanan</span>
                    <strong>Rp {simResult.pph21Monthly.toLocaleString('id-ID')}</strong>
                  </div>
                </div>

                <div style={{ marginTop: 18 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <strong>Tabel Lapisan Tarif TER ({activeTerCat})</strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {(['A', 'B', 'C'] as TerCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          className={`erp-button ${activeTerCat === cat ? '' : 'secondary'}`}
                          style={{ padding: '5px 10px' }}
                          onClick={() => setActiveTerCat(cat)}
                        >
                          TER {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="erp-table-scroll" style={{ maxHeight: 240, overflowY: 'auto' }}>
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Batas Penghasilan Bruto Bulanan (Rp)</th>
                          <th>Tarif Efektif (%)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {config.taxAndBpjs.terBrackets[activeTerCat].slice(0, 18).map((b, idx) => (
                          <tr key={idx}>
                            <td>s/d Rp {b.maxBruto.toLocaleString('id-ID')}</td>
                            <td>
                              {canEdit ? (
                                <input
                                  type="number"
                                  step="0.25"
                                  style={{
                                    width: 80,
                                    padding: '4px 8px',
                                    border: '1px solid #d5dde6',
                                    borderRadius: 5,
                                  }}
                                  value={b.ratePct}
                                  onChange={(e) => {
                                    const val = Number(e.target.value) || 0;
                                    updateConfig((prev) => {
                                      const list = [...prev.taxAndBpjs.terBrackets[activeTerCat]];
                                      list[idx] = { ...list[idx], ratePct: val };
                                      return {
                                        ...prev,
                                        taxAndBpjs: {
                                          ...prev.taxAndBpjs,
                                          terBrackets: {
                                            ...prev.taxAndBpjs.terBrackets,
                                            [activeTerCat]: list,
                                          },
                                        },
                                      };
                                    });
                                  }}
                                />
                              ) : (
                                <strong>{b.ratePct}%</strong>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ATTENDANCE & WORK HOURS PnP */}
        {tab === 'attendance' && (
          <div className="erp-pnp-body">
            <div className="erp-pnp-grid">
              <div className="erp-pnp-card">
                <h3>1. Jam Kerja Operasional & Toleransi Kehadiran</h3>
                <p>
                  Atur jam masuk, jam pulang, batas toleransi keterlambatan, dan potongan otomatis
                  pada slip gaji.
                </p>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Jam Masuk Default (Check-In)</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={config.attendance.defaultCheckIn}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: { ...prev.attendance, defaultCheckIn: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Jam Pulang Default (Check-Out)</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={config.attendance.defaultCheckOut}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: { ...prev.attendance, defaultCheckOut: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Mulai Istirahat</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={config.attendance.breakStart}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: { ...prev.attendance, breakStart: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Selesai Istirahat</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={config.attendance.breakEnd}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: { ...prev.attendance, breakEnd: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Toleransi Keterlambatan (Grace Period Menit)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={config.attendance.gracePeriodMinutes}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: {
                            ...prev.attendance,
                            gracePeriodMinutes: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Radius Geofence Lokasi Kantor (Meter)</label>
                    <input
                      type="number"
                      min={10}
                      disabled={!canEdit}
                      value={config.attendance.geofenceRadiusMeters}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: {
                            ...prev.attendance,
                            geofenceRadiusMeters: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Potongan Denda per Keterlambatan (Rp)</label>
                    <input
                      type="number"
                      step="10000"
                      disabled={!canEdit}
                      value={config.attendance.latePenaltyPerOccurrence}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: {
                            ...prev.attendance,
                            latePenaltyPerOccurrence: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Potongan Mangkir / Alpha per Hari (Rp)</label>
                    <input
                      type="number"
                      step="25000"
                      disabled={!canEdit}
                      value={config.attendance.absentPenaltyPerDay}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          attendance: {
                            ...prev.attendance,
                            absentPenaltyPerDay: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    className="erp-button"
                    onClick={() =>
                      notifySaved('Parameter jam kerja & kebijakan absensi berhasil disimpan.')
                    }
                  >
                    <Save size={16} />
                    Simpan Kebijakan Jam Kerja
                  </button>
                )}
              </div>

              <div className="erp-pnp-card">
                <h3>2. Pintasan Master Jadwal & Kehadiran Database</h3>
                <p>
                  Kelola shift per cabang dan kalender libur nasional yang tersimpan di database
                  PostgreSQL (`sc_company.work_schedules` & `sc_calendar`).
                </p>
                <div className="erp-module-links" style={{ gridTemplateColumns: '1fr' }}>
                  <Link className="erp-module-link" href="/perusahaan/jadwal-kerja">
                    <div>
                      <strong>Master Pola Jadwal Kerja (Work Schedules)</strong>
                      <p>Kelola jadwal Regular Head Office, Engineering Core, dan Shift Cabang.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                  <Link className="erp-module-link" href="/perusahaan/jam-kerja">
                    <div>
                      <strong>Pengaturan Jam Kerja per Hari (Work Schedule Days)</strong>
                      <p>Ubah jam masuk/pulang spesifik dari Senin hingga Minggu di database.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                  <Link className="erp-module-link" href="/calendar">
                    <div>
                      <strong>Kalender Kerja & Hari Libur Nasional</strong>
                      <p>Atur cuti bersama dan hari libur resmi perusahaan.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                  <Link className="erp-module-link" href="/absensi/request-type">
                    <div>
                      <strong>Master Jenis Pengajuan Izin & Cuti</strong>
                      <p>Tambah atau ubah kategori izin dan cuti yang dapat diajukan karyawan.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CONTRACT, LEAVE QUOTA & DINAS PnP */}
        {tab === 'contract' && (
          <div className="erp-pnp-body">
            <div className="erp-pnp-grid">
              <div className="erp-pnp-card">
                <h3>1. Kebijakan Masa Kontrak (PKWT/PKWTT) & Kuota Cuti per Jabatan</h3>
                <p>
                  Atur durasi standar kontrak kerja, masa evaluasi probation, serta hak cuti tahunan
                  berdasarkan level jabatan.
                </p>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Durasi Default Kontrak PKWT (Bulan)</label>
                    <input
                      type="number"
                      min={1}
                      disabled={!canEdit}
                      value={config.contract.defaultPkwtMonths}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          contract: {
                            ...prev.contract,
                            defaultPkwtMonths: Number(e.target.value) || 12,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Masa Evaluasi Probation (Bulan)</label>
                    <input
                      type="number"
                      min={1}
                      disabled={!canEdit}
                      value={config.contract.probationMonths}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          contract: {
                            ...prev.contract,
                            probationMonths: Number(e.target.value) || 3,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Notifikasi Kontrak Akan Berakhir (H-Hari)</label>
                    <input
                      type="number"
                      min={7}
                      disabled={!canEdit}
                      value={config.contract.contractExpiryNoticeDays}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          contract: {
                            ...prev.contract,
                            contractExpiryNoticeDays: Number(e.target.value) || 30,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Maksimal Carry-Over Sisa Cuti (Hari)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={config.contract.maxLeaveCarryOverDays}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          contract: {
                            ...prev.contract,
                            maxLeaveCarryOverDays: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </div>
                </div>

                <h4 style={{ margin: '18px 0 10px', fontSize: 12 }}>
                  Kuota Cuti Tahunan (Hari/Tahun) & Plafon Uang Harian Dinas per Level Jabatan
                </h4>
                <div className="erp-table-scroll">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Level Jabatan</th>
                        <th>Kuota Cuti Tahunan (Hari)</th>
                        <th>Plafon Uang Saku Dinas / Hari (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['STAFF', 'SUPERVISOR', 'MANAGER', 'DIRECTOR', 'OWNER'] as const).map(
                        (lv) => (
                          <tr key={lv}>
                            <td>
                              <strong>{lv}</strong>
                            </td>
                            <td>
                              <input
                                type="number"
                                disabled={!canEdit}
                                value={config.contract.leaveQuotaByLevel[lv]}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 12;
                                  updateConfig((prev) => ({
                                    ...prev,
                                    contract: {
                                      ...prev.contract,
                                      leaveQuotaByLevel: {
                                        ...prev.contract.leaveQuotaByLevel,
                                        [lv]: v,
                                      },
                                    },
                                  }));
                                }}
                                style={{
                                  width: 85,
                                  padding: '5px 8px',
                                  border: '1px solid #d5dde6',
                                  borderRadius: 5,
                                }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="50000"
                                disabled={!canEdit}
                                value={config.contract.dinasDailyAllowanceByLevel[lv]}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 0;
                                  updateConfig((prev) => ({
                                    ...prev,
                                    contract: {
                                      ...prev.contract,
                                      dinasDailyAllowanceByLevel: {
                                        ...prev.contract.dinasDailyAllowanceByLevel,
                                        [lv]: v,
                                      },
                                    },
                                  }));
                                }}
                                style={{
                                  width: 150,
                                  padding: '5px 8px',
                                  border: '1px solid #d5dde6',
                                  borderRadius: 5,
                                }}
                              />
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="erp-pnp-card">
                <h3>2. Manajemen Kontrak & Komponen Gaji Database</h3>
                <p>
                  Kelola kontrak karyawan aktif, mutasi/promosi jabatan, dan master komponen
                  tunjangan di database (`sc_contract`).
                </p>
                <div className="erp-module-links" style={{ gridTemplateColumns: '1fr' }}>
                  <Link className="erp-module-link" href="/karyawan/kontrak">
                    <div>
                      <strong>Daftar Kontrak Kerja, Promosi & Mutasi Karyawan</strong>
                      <p>Kelola masa berlaku kontrak PKWT/PKWTT dan penempatan cabang.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                  <Link
                    className="erp-module-link"
                    href="/karyawan/kontrak/contract-component-type"
                  >
                    <div>
                      <strong>Master Jenis Komponen Gaji & Tunjangan</strong>
                      <p>Tambah komponen penerimaan baru untuk kontrak karyawan.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                  <Link className="erp-module-link" href="/absensi/annual-leave">
                    <div>
                      <strong>Saldo & Kuota Cuti Tahunan Karyawan</strong>
                      <p>Sesuaikan saldo cuti tahunan per individu di database.</p>
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: COMPANY IDENTITY & ACTIVE POLICIES */}
        {tab === 'company' && (
          <div className="erp-pnp-body">
            <div className="erp-pnp-grid">
              <div className="erp-pnp-card">
                <h3>1. Identitas Aplikasi, Pemotong Pajak & Penandatangan Slip Gaji</h3>
                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Nama Aplikasi / Brand ERP</label>
                    <input
                      disabled={!canEdit}
                      value={config.app.appName}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          app: { ...prev.app, appName: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Tagline Workspace</label>
                    <input
                      disabled={!canEdit}
                      value={config.app.appTagline}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          app: { ...prev.app, appTagline: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label>Nama Legal Perusahaan (Tampil di Kop Kwitansi Slip Gaji)</label>
                  <input
                    disabled={!canEdit}
                    value={config.app.companyLegalName}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        app: { ...prev.app, companyLegalName: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>NPWP Perusahaan Pemotong PPh 21</label>
                    <input
                      disabled={!canEdit}
                      value={config.app.companyNPWP}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          app: { ...prev.app, companyNPWP: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Tanggal Cut-Off & Tanggal Gajian</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        disabled={!canEdit}
                        value={config.app.payrollCutoffDay}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            app: {
                              ...prev.app,
                              payrollCutoffDay: Number(e.target.value) || 25,
                            },
                          }))
                        }
                      />
                      <input
                        type="number"
                        min={1}
                        max={31}
                        disabled={!canEdit}
                        value={config.app.payrollPayDay}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            app: { ...prev.app, payrollPayDay: Number(e.target.value) || 28 },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="erp-form-columns">
                  <div className="erp-field">
                    <label>Pejabat Penandatangan Slip Gaji</label>
                    <input
                      disabled={!canEdit}
                      value={config.app.payslipSignatoryName}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          app: { ...prev.app, payslipSignatoryName: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="erp-field">
                    <label>Jabatan Penandatangan</label>
                    <input
                      disabled={!canEdit}
                      value={config.app.payslipSignatoryTitle}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          app: { ...prev.app, payslipSignatoryTitle: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="erp-pnp-card">
                <h3>2. Daftar Kebijakan & Peraturan Perusahaan (Company Policies)</h3>
                {canEdit && (
                  <div className="erp-pnp-formula-box" style={{ marginBottom: 16 }}>
                    <strong>Tambah Kebijakan Perusahaan Baru</strong>
                    <div className="erp-form-columns" style={{ marginTop: 10 }}>
                      <div className="erp-field">
                        <label>Kode Kebijakan</label>
                        <input value={newPolCode} onChange={(e) => setNewPolCode(e.target.value)} />
                      </div>
                      <div className="erp-field">
                        <label>Kategori</label>
                        <select
                          value={newPolCategory}
                          onChange={(e) =>
                            setNewPolCategory(e.target.value as CompanyPolicyItem['category'])
                          }
                        >
                          <option value="KEHADIRAN">Kehadiran & Jam Kerja</option>
                          <option value="KONTRAK">Kontrak & Cuti</option>
                          <option value="PAJAK_PAYROLL">Pajak & Penggajian</option>
                          <option value="ETIKA_KERJA">Etika & Disiplin</option>
                          <option value="FASILITAS">Fasilitas & Dinas</option>
                        </select>
                      </div>
                    </div>
                    <div className="erp-field">
                      <label>Judul Kebijakan</label>
                      <input
                        value={newPolTitle}
                        onChange={(e) => setNewPolTitle(e.target.value)}
                        placeholder="Contoh: Kebijakan Lembur Hari Libur Nasional"
                      />
                    </div>
                    <div className="erp-field">
                      <label>Isi Ringkasan Peraturan</label>
                      <textarea
                        rows={2}
                        value={newPolSummary}
                        onChange={(e) => setNewPolSummary(e.target.value)}
                        placeholder="Tuliskan rincian aturan yang wajib dipatuhi..."
                      />
                    </div>
                    <button type="button" className="erp-button" onClick={handleAddPolicy}>
                      <Plus size={15} />
                      Terbitkan Kebijakan
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {config.policies.map((pol) => (
                    <div className="erp-policy-item" key={pol.id}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="erp-badge">{pol.code}</span>
                          <span className="erp-badge success">{pol.category}</span>
                          <small style={{ color: '#8492a4' }}>Berlaku: {pol.effectiveDate}</small>
                        </div>
                        <strong style={{ display: 'block', marginTop: 6 }}>{pol.title}</strong>
                        <p style={{ margin: '4px 0 0', fontSize: 11, color: '#617185' }}>
                          {pol.summary}
                        </p>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          className="erp-button secondary"
                          style={{ padding: '6px 9px' }}
                          title="Hapus kebijakan"
                          onClick={() => {
                            updateConfig((prev) => ({
                              ...prev,
                              policies: prev.policies.filter((p) => p.id !== pol.id),
                            }));
                            notifySaved(`Kebijakan ${pol.code} dihapus.`);
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
