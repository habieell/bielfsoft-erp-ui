'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Upload, UserCheck, ExternalLink, RefreshCw } from 'lucide-react';
import axiosInstance from '@/utils/axios';

interface ChannelPub {
  channel: string;
  status: string;
  last_error?: string;
}

interface JobRow {
  id: string;
  slug: string;
  title: string;
  department_name: string;
  location: string;
  status: string;
  applicant_count: number;
  channels?: ChannelPub[];
}

interface ApplicationRow {
  id: string;
  job_id: string;
  job_title: string;
  candidate_name: string;
  candidate_email: string;
  source_channel: string;
  stage: string;
  cv_url: string;
  hired_user_id?: string;
}

const STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const;

export default function RecruiterATSPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [apps, setApps] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Tangerang / Hybrid');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [jRes, aRes] = await Promise.all([
        axiosInstance.get('v1/recruitment/jobs'),
        axiosInstance.get('v1/recruitment/applications'),
      ]);
      setJobs(Array.isArray(jRes.data?.data) ? jRes.data.data : []);
      setApps(Array.isArray(aRes.data?.data) ? aRes.data.data : []);
    } catch {
      setFeedback('Gagal memuat data rekrutmen. Pastikan login sebagai HR / Admin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await axiosInstance.post('v1/recruitment/jobs', {
        title: title.trim(),
        department_name: department,
        location,
        publish_now: true,
      });
      setTitle('');
      setFeedback('Lowongan dibuat dan langsung tayang di Portal Karier (/careers).');
      await loadAll();
    } catch {
      setFeedback('Gagal membuat lowongan.');
    }
  }

  async function handleGlintsCSV(jobId: string, file: File | null) {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await axiosInstance.post(`v1/recruitment/jobs/${jobId}/import/glints-csv`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const r = res.data?.data;
      setFeedback(
        `Impor Glints selesai: ${r?.imported ?? 0} masuk, ${r?.duplicates_skipped ?? 0} duplikat dilewati, ${r?.row_errors?.length ?? 0} baris error.`
      );
      await loadAll();
    } catch {
      setFeedback('Gagal mengimpor file CSV Glints.');
    }
  }

  async function handleMoveStage(appId: string, stage: string) {
    try {
      await axiosInstance.patch(`v1/recruitment/applications/${appId}/stage`, { stage });
      setFeedback(`Tahap kandidat dipindahkan ke ${stage}.`);
      await loadAll();
    } catch {
      setFeedback('Gagal memindahkan tahap seleksi.');
    }
  }

  async function handleHire(appId: string) {
    try {
      const res = await axiosInstance.post(`v1/recruitment/applications/${appId}/hire`);
      setFeedback(
        `Kandidat diterima! Akun onboarding karyawan otomatis dibuat (User ID: ${res.data?.data?.hired_user_id}).`
      );
      await loadAll();
    } catch {
      setFeedback('Gagal meneruskan kandidat ke onboarding.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Rekrutmen &amp; ATS Terpadu</h1>
            <p className="text-xs text-slate-500">
              Kelola lowongan, status kanal (Portal Karier, Glints CSV, JobStreet/SEEK), seleksi
              kandidat, dan handoff onboarding.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/careers"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Lihat Portal Karier
            </a>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            {feedback}
          </div>
        )}

        {/* Create Job Form */}
        <form
          onSubmit={handleCreateJob}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-4"
        >
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul lowongan (mis. Senior Go Engineer)"
            className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
          />
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Departemen"
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokasi"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Tayangkan
            </button>
          </div>
        </form>

        {/* Jobs & Channel Status */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
            Lowongan &amp; Status per Kanal ({jobs.length})
          </div>
          {loading ? (
            <div className="p-6 text-xs text-slate-500">Memuat data...</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between gap-3 p-4 text-xs md:flex-row md:items-center"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{job.title}</div>
                    <div className="text-slate-500">
                      {job.department_name} • {job.location} • {job.applicant_count} pelamar
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(job.channels || []).map((ch) => (
                        <span
                          key={ch.channel}
                          title={ch.last_error || ''}
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            ch.status === 'PUBLISHED'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : ch.status === 'FAILED'
                                ? 'border-rose-200 bg-rose-50 text-rose-700'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ch.channel}: {ch.status}
                        </span>
                      ))}
                    </div>
                  </div>

                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" /> Impor CSV Glints
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={(e) => void handleGlintsCSV(job.id, e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Applications Pipeline */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
            Pipeline Kandidat ({apps.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500 uppercase">
                  <th className="px-4 py-2.5">Kandidat</th>
                  <th className="px-4 py-2.5">Lowongan</th>
                  <th className="px-4 py-2.5">Sumber</th>
                  <th className="px-4 py-2.5">Tahap</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{app.candidate_name}</div>
                      <div className="text-slate-500">{app.candidate_email}</div>
                    </td>
                    <td className="px-4 py-3">{app.job_title}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">{app.source_channel}</td>
                    <td className="px-4 py-3">
                      <select
                        value={app.stage}
                        onChange={(e) => void handleMoveStage(app.id, e.target.value)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {app.hired_user_id ? (
                        <span className="font-mono text-[11px] text-emerald-700">Onboarded</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleHire(app.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-medium text-white hover:bg-emerald-700"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Terima &rarr; Onboarding
                        </button>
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
  );
}
