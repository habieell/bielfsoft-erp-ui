'use client';

import React, { useEffect, useState } from 'react';
import { Briefcase, MapPin, CheckCircle2, Send, Building2, X } from 'lucide-react';

interface PublicJob {
  id: string;
  slug: string;
  title: string;
  department_name: string;
  location: string;
  employment_type: string;
  work_mode: string;
  salary_min: number;
  salary_max: number;
  description: string;
  requirements: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_HOST_API || 'http://localhost:9001/').replace(/\/$/, '');

function formatIDR(n: number) {
  if (!n) return '';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);
}

export default function PublicCareersPage() {
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<PublicJob | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/v1/careers/jobs`);
        const json = await res.json();
        if (!active) return;
        setJobs(Array.isArray(json?.data) ? json.data : []);
      } catch {
        if (active) setError('Gagal memuat daftar lowongan. Pastikan server ERP sedang berjalan.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await fetch(`${API_BASE}/v1/careers/jobs/${selectedJob.slug}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          cv_url: cvUrl,
          linkedin_url: linkedinUrl,
          cover_letter: coverLetter,
          source_channel: 'CAREER_PORTAL',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitMsg({ ok: false, text: json?.message || 'Gagal mengirim lamaran.' });
        return;
      }
      setSubmitMsg({
        ok: true,
        text: `Lamaran berhasil diterima! Nomor referensi Anda: ${json?.data?.id || 'tercatat'}.`,
      });
      setFullName('');
      setEmail('');
      setPhone('');
      setCvUrl('');
      setLinkedinUrl('');
      setCoverLetter('');
    } catch {
      setSubmitMsg({ ok: false, text: 'Koneksi terputus saat mengirim lamaran.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-400">
            <Building2 className="h-3.5 w-3.5" /> BIELSOFT CAREERS PORTAL
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Posisi Terbuka</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Lamar langsung dari ponsel atau desktop. Lamaran Anda langsung masuk ke sistem seleksi
            HR tanpa perantara.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {loading && (
          <div className="py-12 text-center text-sm text-slate-500">Memuat lowongan terbuka...</div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}
        {!loading && !error && jobs.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada lowongan terbuka saat ini. Silakan cek kembali dalam waktu dekat.
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                    {job.employment_type}
                  </span>
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">
                    {job.work_mode}
                  </span>
                </div>
                <h2 className="mt-2.5 text-base font-semibold text-slate-900">{job.title}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  {job.department_name && (
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" /> {job.department_name}
                    </span>
                  )}
                  {job.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                  )}
                </div>
                {job.salary_min > 0 && (
                  <div className="mt-2 font-mono text-xs text-slate-700">
                    {formatIDR(job.salary_min)}
                    {job.salary_max > job.salary_min ? ` – ${formatIDR(job.salary_max)}` : ''}
                  </div>
                )}
                {job.description && (
                  <p className="mt-3 line-clamp-3 text-xs text-slate-600">{job.description}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedJob(job);
                  setSubmitMsg(null);
                }}
                className="mt-4 w-full cursor-pointer rounded-lg bg-slate-900 py-2.5 text-xs font-medium text-white transition hover:bg-slate-800"
              >
                Lamar Posisi Ini
              </button>
            </div>
          ))}
        </div>
      </main>

      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleApply}
            className="max-h-[90vh] w-full space-y-3.5 overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 text-xs sm:max-w-lg sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] text-slate-500">LAMARAN ONLINE</div>
                <h3 className="text-base font-semibold text-slate-900">{selectedJob.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitMsg && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 ${
                  submitMsg.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {submitMsg.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{submitMsg.text}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block font-medium text-slate-700">Nama Lengkap *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Nama sesuai KTP"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="nama@email.com"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">No. WhatsApp / HP</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="+62 812..."
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Link CV (Google Drive / PDF URL)
              </label>
              <input
                value={cvUrl}
                onChange={(e) => setCvUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700">LinkedIn / Portofolio</label>
              <input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700">Catatan Singkat</label>
              <textarea
                rows={3}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Ceritakan pengalaman relevan Anda..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Mengirim Lamaran...' : 'Kirim Lamaran'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
