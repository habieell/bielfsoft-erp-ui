'use client';
import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import useSWR, { useSWRConfig } from 'swr';
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  FilePlus2,
  Paperclip,
  Plus,
  Send,
  X,
} from 'lucide-react';
import axios from '@/utils/axios';
import { createIzin } from '@/api/izin';
import { createLeave } from '@/api/leave';
import { useAuthContext } from '@/auth/hooks';
import { BackLink, ErrorState, PageTitle } from './components';
import { dateLabel, RequestKind } from './workflow';
type RequestType = { id: string; code: string; name: string; kind: string };
export default function NewRequest() {
  const sp = useSearchParams();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { user, contract } = useAuthContext();
  const [kind, setKind] = useState<RequestKind>(sp.get('kind') === 'leave' ? 'leave' : 'permit');
  const [typeId, setTypeId] = useState('');
  const [date, setDate] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const submitting = useRef(false);
  const {
    data: types,
    error: typeError,
    isLoading,
    mutate: reload,
  } = useSWR(user?.id ? ['erp-types', user.id, kind] : null, async () => {
    const res = await axios.get('/v1/request-type', {
      params: { kind: kind === 'leave' ? 'LEAVE' : 'PERMIT', per_page: 100 },
    });
    return (res.data.data || []).filter(
      (t: RequestType) => t.kind === (kind === 'leave' ? 'LEAVE' : 'PERMIT')
    ) as RequestType[];
  });
  const selected =
    types?.find((t) => t.id === typeId) ||
    types?.find((t) => t.code === (kind === 'leave' ? 'ANNUAL_LEAVE' : 'ABSENT_LEAVE')) ||
    types?.[0];
  const needsStart = ['LATE_ARRIVAL', 'LEAVE_DURING_WORK_HOURS'].includes(selected?.code || '');
  const needsEnd = ['EARLY_LEAVE', 'LEAVE_DURING_WORK_HOURS'].includes(selected?.code || '');
  const selectedDates = kind === 'leave' ? dates : date ? [date] : [];
  function addDate() {
    if (date) {
      setDates((prev) => [...new Set([...prev, date])].sort());
      setDate('');
    }
  }
  function prepare(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!selected || !selectedDates.length) {
      setError('Pilih jenis dan setidaknya satu tanggal pengajuan.');
      return;
    }
    if (needsStart && needsEnd && startTime >= endTime) {
      setError('Jam selesai harus setelah jam mulai.');
      return;
    }
    setReview(true);
  }
  async function submit() {
    if (!selected || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      if (kind === 'permit')
        await createIzin({
          type_id: selected.id,
          type_code: selected.code,
          start_date: date,
          end_date: date,
          start_time: needsStart ? startTime || undefined : undefined,
          end_time: needsEnd ? endTime || undefined : undefined,
          note,
          attachments: files,
        });
      else
        await createLeave({
          type_id: selected.id,
          type_code: selected.code,
          dates,
          note,
          attachments: files,
        } as Parameters<typeof createLeave>[0]);
      await mutate((key) => Array.isArray(key) && String(key[0]).startsWith('erp-'), undefined, {
        revalidate: true,
      });
      setCreated(true);
    } catch (err: any) {
      setError(err?.message || 'Pengajuan belum terkirim. Periksa data lalu coba lagi.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  if (user?.role !== 'EMPLOYEE')
    return (
      <div className="erp-page">
        <BackLink />
        <PageTitle
          title="Layanan pengajuan karyawan"
          description="Akun ini tidak memiliki hak membuat pengajuan pribadi. Gunakan kotak persetujuan untuk meninjau tugas Anda."
        />
        <Link className="erp-button" href="/workspace/approvals">
          Buka persetujuan
        </Link>
      </div>
    );
  if (created)
    return (
      <div className="erp-page">
        <section className="erp-panel erp-created">
          <span>
            <CheckCheck size={35} />
          </span>
          <p className="erp-eyebrow">PENGAJUAN TERKIRIM</p>
          <h1>Pengajuan Anda siap ditinjau.</h1>
          <p>
            Atasan yang ditugaskan akan meninjau pengajuan ini. Pantau keputusan dan catatannya dari
            daftar pengajuan.
          </p>
          <button className="erp-button" onClick={() => router.push('/workspace/requests')}>
            Lihat pengajuan saya
            <ArrowRight size={16} />
          </button>
        </section>
      </div>
    );
  return (
    <div className="erp-page">
      <BackLink />
      <PageTitle
        eyebrow="LAYANAN MANDIRI"
        title="Buat pengajuan"
        description="Lengkapi informasi, tinjau ringkasan, lalu kirim ke approver."
      />
      <div className="erp-flow-strip">
        <span className={!review ? 'current' : 'complete'}>
          01 <b>Isi pengajuan</b>
        </span>
        <i />
        <span className={review ? 'current' : ''}>
          02 <b>Tinjau & kirim</b>
        </span>
        <i />
        <span>
          03 <b>Persetujuan</b>
        </span>
      </div>
      <div className="erp-detail-grid">
        <section className="erp-panel">
          <div className="erp-panel-heading">
            <FilePlus2 size={19} />
            <h2>{review ? 'Tinjau pengajuan' : 'Informasi pengajuan'}</h2>
          </div>
          {typeError ? (
            <ErrorState retry={() => reload()} />
          ) : review ? (
            <div className="erp-form">
              <dl className="erp-review-facts">
                <div>
                  <dt>Jenis pengajuan</dt>
                  <dd>{selected?.name}</dd>
                </div>
                <div>
                  <dt>Tanggal</dt>
                  <dd>{selectedDates.map(dateLabel).join(' · ')}</dd>
                </div>
                {(startTime || endTime) && (
                  <div>
                    <dt>Waktu</dt>
                    <dd>
                      {startTime || '—'} – {endTime || '—'}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Alasan</dt>
                  <dd>{note || 'Tidak ada catatan.'}</dd>
                </div>
                <div>
                  <dt>Lampiran</dt>
                  <dd>
                    {files.length ? files.map((f) => f.name).join(', ') : 'Tidak ada lampiran.'}
                  </dd>
                </div>
              </dl>
              <p className="erp-review-note">
                Pastikan tanggal dan jenis pengajuan sudah benar. Pengajuan akan dikirim sesuai alur
                persetujuan organisasi.
              </p>
              {error && (
                <p role="alert" className="erp-form-error">
                  {error}
                </p>
              )}
              <div className="erp-form-actions">
                <button
                  disabled={busy}
                  className="erp-button secondary"
                  onClick={() => setReview(false)}
                >
                  <ArrowLeft size={15} />
                  Ubah isian
                </button>
                <button className="erp-button" disabled={busy} onClick={submit}>
                  <Send size={15} />
                  {busy ? 'Mengirim…' : 'Kirim pengajuan'}
                </button>
              </div>
            </div>
          ) : (
            <form className="erp-form" onSubmit={prepare}>
              <div className="erp-type-picker">
                <button
                  type="button"
                  aria-pressed={kind === 'permit'}
                  className={kind === 'permit' ? 'active' : ''}
                  onClick={() => {
                    setKind('permit');
                    setTypeId('');
                  }}
                >
                  Izin<small>Kebutuhan kehadiran harian</small>
                </button>
                <button
                  type="button"
                  aria-pressed={kind === 'leave'}
                  className={kind === 'leave' ? 'active' : ''}
                  onClick={() => {
                    setKind('leave');
                    setTypeId('');
                  }}
                >
                  Cuti<small>Hak cuti dan hari istirahat</small>
                </button>
              </div>
              <label htmlFor="request-type">
                Jenis {kind === 'leave' ? 'cuti' : 'izin'} <em>*</em>
              </label>
              <select
                id="request-type"
                required
                value={selected?.id || ''}
                disabled={isLoading}
                onChange={(e) => setTypeId(e.target.value)}
              >
                {isLoading && <option value="">Memuat jenis…</option>}
                {types?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <label htmlFor="request-date">
                {kind === 'leave' ? 'Pilih tanggal cuti' : 'Tanggal izin'} <em>*</em>
              </label>
              <div className="erp-date-input">
                <input
                  id="request-date"
                  type="date"
                  value={date}
                  required={kind === 'permit'}
                  onChange={(e) => setDate(e.target.value)}
                />
                {kind === 'leave' && (
                  <button
                    type="button"
                    className="erp-button secondary"
                    disabled={!date}
                    onClick={addDate}
                  >
                    <Plus size={15} />
                    Tambah tanggal
                  </button>
                )}
              </div>
              {kind === 'leave' && (
                <>
                  <p className="erp-field-help">
                    Tambahkan satu atau beberapa tanggal. Hari yang dipilih ditampilkan di bawah.
                  </p>
                  <div className="erp-date-chips">
                    {dates.map((d) => (
                      <span key={d}>
                        {dateLabel(d)}
                        <button
                          type="button"
                          aria-label={`Hapus tanggal ${d}`}
                          onClick={() => setDates(dates.filter((x) => x !== d))}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                </>
              )}
              {(needsStart || needsEnd) && (
                <div className="erp-form-columns">
                  {needsStart && (
                    <div>
                      <label htmlFor="request-start">Jam mulai</label>
                      <input
                        id="request-start"
                        type="time"
                        required
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                      />
                    </div>
                  )}
                  {needsEnd && (
                    <div>
                      <label htmlFor="request-end">Jam selesai</label>
                      <input
                        id="request-end"
                        type="time"
                        required
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}
              <label htmlFor="request-note">Alasan / keterangan</label>
              <textarea
                id="request-note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Jelaskan kebutuhan pengajuan Anda…"
              />
              <label htmlFor="request-files">
                <Paperclip size={15} />
                Lampiran <span>opsional</span>
              </label>
              <input
                id="request-files"
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              <p className="erp-field-help">PDF, gambar, atau dokumen pendukung.</p>
              {error && (
                <p role="alert" className="erp-form-error">
                  {error}
                </p>
              )}
              <div className="erp-form-actions">
                <Link className="erp-button secondary" href="/workspace/requests">
                  Batal
                </Link>
                <button className="erp-button" disabled={isLoading || !selected}>
                  Tinjau pengajuan
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          )}
        </section>
        <aside className="erp-panel erp-request-context">
          <p className="erp-eyebrow">PEMOHON</p>
          <div className="erp-context-avatar">{user?.first_name?.charAt(0)}</div>
          <h2>{[user?.first_name, user?.last_name].filter(Boolean).join(' ')}</h2>
          <p>{user?.nip}</p>
          <dl>
            <dt>Perusahaan</dt>
            <dd>{contract?.company?.name || '—'}</dd>
            <dt>Unit kerja</dt>
            <dd>{contract?.department?.name || '—'}</dd>
          </dl>
          <div className="erp-context-note">
            <CheckCheck size={19} />
            <p>Setelah dikirim, pengajuan masuk ke atasan dan HR sesuai aturan organisasi.</p>
          </div>
          <small>Isian belum tersimpan sampai Anda menekan Kirim pengajuan.</small>
        </aside>
      </div>
    </div>
  );
}
