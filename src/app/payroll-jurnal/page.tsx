'use client';

import React, { useCallback, useEffect, useState } from 'react';
import axios from '@/utils/axios';

type JournalLine = {
  account_code: string;
  account_name: string;
  cost_center: string;
  debit: number;
  credit: number;
  description: string;
};

type JournalBatch = {
  id?: string;
  period: string;
  idempotency_key: string;
  status: string;
  total_debit: number;
  total_credit: number;
  balanced: boolean;
  external_journal_ref?: string;
  lines?: JournalLine[];
};

function fmtIDR(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export default function PayrollJurnalPage() {
  const [period, setPeriod] = useState('2026-12');
  const [costCenter, setCostCenter] = useState('HQ-GENERAL');
  const [grossSalary, setGrossSalary] = useState('120000000');
  const [companyBPJS, setCompanyBPJS] = useState('6500000');
  const [employeeBPJS, setEmployeeBPJS] = useState('3600000');
  const [pph21Tax, setPph21Tax] = useState('8400000');

  const [preview, setPreview] = useState<JournalBatch | null>(null);
  const [batches, setBatches] = useState<JournalBatch[]>([]);
  const [jurnalRef, setJurnalRef] = useState('');
  const [reconcilePeriod, setReconcilePeriod] = useState('2026-12');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadBatches = useCallback(async () => {
    try {
      const res = await axios.get('v1/payroll-reconciliation/batches');
      setBatches(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      // ignore if not logged in yet
    }
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const payload = () => ({
    period,
    cost_center: costCenter,
    gross_salary: Number(grossSalary) || 0,
    company_bpjs: Number(companyBPJS) || 0,
    employee_bpjs: Number(employeeBPJS) || 0,
    pph21_tax: Number(pph21Tax) || 0,
  });

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await axios.post('v1/payroll-reconciliation/preview', payload());
      setPreview(res.data?.data || null);
      setFeedback('Pratinjau jurnal seimbang (Debit = Kredit). Siap diekspor ke Mekari Jurnal.');
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Gagal menghitung pratinjau jurnal.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCSV = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await axios.post('v1/payroll-reconciliation/export-mekari-csv', payload(), {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mekari-jurnal-payroll-${period}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback(`CSV Mekari Jurnal periode ${period} berhasil diunduh (idempotent).`);
      await loadBatches();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Gagal ekspor CSV Mekari Jurnal.');
    } finally {
      setBusy(false);
    }
  };

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jurnalRef.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await axios.post('v1/payroll-reconciliation/reconcile', {
        period: reconcilePeriod,
        external_journal_ref: jurnalRef.trim(),
      });
      setFeedback(
        `Referensi Mekari Jurnal ${jurnalRef.trim()} berhasil ditautkan ke periode ${reconcilePeriod}.`
      );
      setJurnalRef('');
      await loadBatches();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'Gagal menautkan referensi jurnal.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Rekonsiliasi Payroll &harr; Mekari Jurnal
        </h1>
        <p className="text-xs text-slate-500">
          Pratinjau jurnal agregat (Debit = Kredit), ekspor CSV idempotent per periode, dan tautkan
          nomor referensi Mekari Jurnal tanpa mengekspos gaji per individu.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs text-white">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Payroll Aggregate Form */}
        <form
          onSubmit={handlePreview}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs"
        >
          <div className="text-sm font-semibold text-slate-900">1. Ringkasan Payroll Periode</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-slate-600">Periode (YYYY-MM)</label>
              <input
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">Cost Center</label>
              <input
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Total Gaji Bruto (IDR)
              </label>
              <input
                type="number"
                value={grossSalary}
                onChange={(e) => setGrossSalary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">BPJS Perusahaan (IDR)</label>
              <input
                type="number"
                value={companyBPJS}
                onChange={(e) => setCompanyBPJS(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">BPJS Karyawan (IDR)</label>
              <input
                type="number"
                value={employeeBPJS}
                onChange={(e) => setEmployeeBPJS(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Total PPh 21 TER (IDR)
              </label>
              <input
                type="number"
                value={pph21Tax}
                onChange={(e) => setPph21Tax(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Pratinjau Jurnal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleExportCSV()}
              className="rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              Ekspor CSV Mekari Jurnal
            </button>
          </div>
        </form>

        {/* Return Reference Reconciliation */}
        <form
          onSubmit={handleReconcile}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs"
        >
          <div className="text-sm font-semibold text-slate-900">
            2. Tautkan Referensi Jurnal Balik (Finance)
          </div>
          <p className="text-slate-500">
            Setelah Finance mem-posting jurnal di Mekari Jurnal, masukkan nomor transaksi Mekari
            agar status payroll berubah menjadi <strong>POSTED</strong>.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-slate-600">Periode Payroll</label>
              <input
                value={reconcilePeriod}
                onChange={(e) => setReconcilePeriod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-600">
                No. Referensi Mekari Jurnal
              </label>
              <input
                required
                value={jurnalRef}
                onChange={(e) => setJurnalRef(e.target.value)}
                placeholder="MJ-2026-00912"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Simpan Referensi &amp; Tandai POSTED
          </button>
        </form>
      </div>

      {/* Balanced Preview Table */}
      {preview && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs">
            <span className="font-semibold text-slate-900">
              Pratinjau Jurnal Periode {preview.period}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono font-semibold text-emerald-700">
              BALANCED • Debit = Kredit = {fmtIDR(preview.total_debit)}
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Akun</th>
                <th className="px-4 py-2.5">Cost Center</th>
                <th className="px-4 py-2.5">Deskripsi</th>
                <th className="px-4 py-2.5 text-right">Debit</th>
                <th className="px-4 py-2.5 text-right">Kredit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(preview.lines || []).map((l, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5 font-mono">
                    {l.account_code} — {l.account_name}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{l.cost_center}</td>
                  <td className="px-4 py-2.5">{l.description}</td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {l.debit > 0 ? fmtIDR(l.debit) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {l.credit > 0 ? fmtIDR(l.credit) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Batch History */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
          Riwayat Batch Rekonsiliasi ({batches.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">Periode</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Total Debit/Kredit</th>
              <th className="px-4 py-2.5">Ref Mekari Jurnal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {batches.map((b) => (
              <tr key={b.period}>
                <td className="px-4 py-2.5 font-mono font-semibold">{b.period}</td>
                <td className="px-4 py-2.5 font-mono">{b.status}</td>
                <td className="px-4 py-2.5 text-right font-mono">{fmtIDR(b.total_debit)}</td>
                <td className="px-4 py-2.5 font-mono text-emerald-700">
                  {b.external_journal_ref || 'Menunggu posting'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
