'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import useSWR, { useSWRConfig } from 'swr';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, CheckCheck, Clock3, FileText, Paperclip, ShieldCheck, X } from 'lucide-react';
import axios from '@/utils/axios';
import { HRIS_CDN_BASE } from '@/config-global';
import { useAuthContext } from '@/auth/hooks';
import { BackLink, ErrorState, PageTitle, StatusBadge } from './components';
import {
  canDecide,
  dateLabel,
  nextApproval,
  periodLabel,
  personName,
  WorkRequest,
  normalizeRequest,
} from './workflow';
export default function RequestDetail({ kind, id }: { kind: string; id: string }) {
  const { user } = useAuthContext();
  const { mutate: mutateAll } = useSWRConfig();
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [success, setSuccess] = useState('');
  const sending = useRef(false);
  const valid = ['permit', 'leave'].includes(kind) && /^[0-9a-f-]{36}$/i.test(id);
  const {
    data: row,
    error,
    isLoading,
    mutate,
  } = useSWR(valid && user?.id ? ['erp-detail', user.id, kind, id] : null, async () => {
    const res = await axios.get(`/v1/${kind}/${id}`);
    return normalizeRequest(res.data.data as WorkRequest);
  });
  async function decide(e: React.FormEvent) {
    e.preventDefault();
    if (!decision || !row || !canDecide(row, user?.id) || sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailure('');
    try {
      await axios.post(`/v1/${kind}/${id}/${decision}`, { note });
      setDecision(null);
      setNote('');
      setSuccess(
        decision === 'approve' ? 'Persetujuan berhasil dicatat.' : 'Penolakan berhasil dicatat.'
      );
      await mutate();
      await mutateAll((key) => Array.isArray(key) && String(key[0]).startsWith('erp-'), undefined, {
        revalidate: true,
      });
    } catch (err: any) {
      setFailure(err?.message || 'Keputusan belum tersimpan. Coba lagi.');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  if (!valid || error) {
    const status = error?.status || error?.code;
    return (
      <div className="erp-page">
        <BackLink />
        {!valid || status === 404 ? (
          <section className="erp-panel erp-empty">
            <ShieldCheck size={28} />
            <h1>Pengajuan tidak tersedia</h1>
            <p>Pengajuan tidak ditemukan atau Anda tidak memiliki akses.</p>
          </section>
        ) : (
          <ErrorState retry={() => mutate()} />
        )}
      </div>
    );
  }
  if (isLoading || !row)
    return (
      <div className="erp-loading" role="status">
        Memuat detail pengajuan…
      </div>
    );
  const allowed = canDecide(row, user?.id);
  const next = nextApproval(row);
  const approvals = [...(row.approvals || [])].sort((a, b) => a.step_order - b.step_order);
  return (
    <div className="erp-page">
      <BackLink href={allowed ? '/workspace/approvals' : '/workspace/requests'}>
        {allowed ? 'Kotak persetujuan' : 'Daftar pengajuan'}
      </BackLink>
      <PageTitle
        eyebrow={`PENGAJUAN #${id.slice(0, 8).toUpperCase()}`}
        title={row.type?.name || (kind === 'leave' ? 'Pengajuan cuti' : 'Pengajuan izin')}
        description={`${personName(row.requester)} · Diajukan ${dateLabel(row.created_at)}`}
        action={<StatusBadge row={row} />}
      />
      {success && (
        <div className="erp-success" role="status">
          <CheckCheck size={18} />
          {success}
        </div>
      )}
      <div className="erp-detail-grid">
        <div className="erp-detail-main">
          <section className="erp-panel">
            <div className="erp-panel-heading">
              <h2>Informasi pengajuan</h2>
            </div>
            <dl className="erp-facts">
              <div>
                <dt>Pemohon</dt>
                <dd>{personName(row.requester)}</dd>
              </div>
              <div>
                <dt>Nomor karyawan</dt>
                <dd>{row.requester?.nip || '—'}</dd>
              </div>
              <div>
                <dt>Tanggal pelaksanaan</dt>
                <dd>{periodLabel(row)}</dd>
              </div>
              <div>
                <dt>Jenis</dt>
                <dd>{row.type?.name || '—'}</dd>
              </div>
            </dl>
            <div className="erp-note">
              <h3>Alasan / keterangan</h3>
              <p>{row.note || 'Tidak ada catatan.'}</p>
              {row.dates && row.dates.length > 1 && <p>{row.dates.map(dateLabel).join(' · ')}</p>}
            </div>
          </section>
          <section className="erp-panel">
            <div className="erp-panel-heading">
              <Paperclip size={17} />
              <h2>Lampiran</h2>
              <span className="erp-count">{row.attachments?.length || 0}</span>
            </div>
            {row.attachments?.length ? (
              <div className="erp-attachments">
                {row.attachments.map((file, index) => {
                  const href = /^https?:\/\//i.test(file.url)
                    ? file.url
                    : `${HRIS_CDN_BASE}/${file.url.replace(/^\//, '')}`;
                  return (
                    <a key={index} href={href} target="_blank" rel="noreferrer">
                      <FileText size={19} />
                      <span>{file.filename || `Lampiran ${index + 1}`}</span>
                      <span>Buka ↗</span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="erp-note">Tidak ada lampiran.</p>
            )}
          </section>
          <details className="erp-panel erp-print-options">
            <summary>
              <FileText size={17} />
              Dokumen & cetak
            </summary>
            <p>Lihat formulir cetak dan unduh PDF untuk kebutuhan arsip.</p>
            <Link
              className="erp-button secondary"
              href={`/absensi/${kind === 'leave' ? 'cuti' : 'izin'}/${btoa(id)}`}
            >
              Buka dokumen
            </Link>
          </details>
        </div>
        <aside className="erp-panel erp-timeline-panel">
          <div className="erp-panel-heading">
            <h2>Alur persetujuan</h2>
          </div>
          <ol className="erp-timeline">
            <li className="done">
              <span>
                <Check size={14} />
              </span>
              <div>
                <strong>Pengajuan dikirim</strong>
                <small>{personName(row.requester)}</small>
                <p>{dateLabel(row.created_at)}</p>
              </div>
            </li>
            {approvals.map((a) => (
              <li
                key={a.step_order}
                className={
                  a.status === 'APPROVE'
                    ? 'done'
                    : a.status === 'REJECT'
                      ? 'rejected'
                      : next?.step_order === a.step_order
                        ? 'current'
                        : ''
                }
              >
                <span>
                  {a.status === 'APPROVE' ? (
                    <Check size={14} />
                  ) : a.status === 'REJECT' ? (
                    <X size={14} />
                  ) : (
                    <Clock3 size={14} />
                  )}
                </span>
                <div>
                  <strong>
                    {a.approver_level === 'HR'
                      ? 'Persetujuan HR'
                      : `Persetujuan ${a.approver_level.toLowerCase()}`}
                  </strong>
                  <small>{personName(a.approver)}</small>
                  <p>
                    {a.status === 'APPROVE'
                      ? 'Disetujui'
                      : a.status === 'REJECT'
                        ? 'Ditolak'
                        : next?.step_order === a.step_order
                          ? 'Menunggu keputusan'
                          : 'Menunggu tahap sebelumnya'}
                    {a.decided_at ? ` · ${dateLabel(a.decided_at)}` : ''}
                  </p>
                  {a.note && <blockquote>{a.note}</blockquote>}
                </div>
              </li>
            ))}
          </ol>
          {allowed ? (
            <div className="erp-decision">
              <h3>Giliran Anda untuk meninjau</h3>
              <p>Periksa tanggal, alasan, dan lampiran sebelum mengambil keputusan.</p>
              <div>
                <button
                  className="erp-button secondary"
                  disabled={busy}
                  onClick={() => {
                    setDecision('reject');
                    setFailure('');
                  }}
                >
                  Tolak
                </button>
                <button
                  className="erp-button"
                  disabled={busy}
                  onClick={() => {
                    setDecision('approve');
                    setFailure('');
                  }}
                >
                  <Check size={15} />
                  Setujui
                </button>
              </div>
            </div>
          ) : (
            <div className="erp-panel-note">
              <ShieldCheck size={16} />
              {next ? 'Menunggu approver berikutnya.' : 'Proses pengajuan telah selesai.'}
            </div>
          )}
        </aside>
      </div>
      <Dialog.Root
        open={Boolean(decision)}
        onOpenChange={(open) => {
          if (!open && !busy) setDecision(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="erp-modal-backdrop" />
          <Dialog.Content
            className="erp-modal erp-modal-fixed"
            onPointerDownOutside={(e) => e.preventDefault()}
            onEscapeKeyDown={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <form onSubmit={decide}>
              <Dialog.Title>
                {decision === 'approve' ? 'Setujui pengajuan ini?' : 'Tolak pengajuan ini?'}
              </Dialog.Title>
              <Dialog.Description>
                Keputusan akan dicatat atas nama {personName(user || undefined)}.
              </Dialog.Description>
              <label htmlFor="decision-note">
                Catatan {decision === 'reject' ? '(wajib)' : '(opsional)'}
              </label>
              <textarea
                id="decision-note"
                autoFocus
                required={decision === 'reject'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={4}
              />
              {failure && (
                <p role="alert" className="erp-form-error">
                  {failure}
                </p>
              )}
              <div className="erp-form-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="erp-button secondary"
                  onClick={() => setDecision(null)}
                >
                  Batal
                </button>
                <button
                  disabled={busy || (decision === 'reject' && !note.trim())}
                  className={`erp-button ${decision === 'reject' ? 'danger' : ''}`}
                >
                  {busy ? 'Menyimpan…' : decision === 'approve' ? 'Ya, setujui' : 'Ya, tolak'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
