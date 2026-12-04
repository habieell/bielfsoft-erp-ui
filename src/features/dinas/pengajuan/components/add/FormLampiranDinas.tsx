// ui-hris/src/features/dinas/pengajuan/components/add/FormLampiranDinas.tsx
'use client';

import Image from 'next/image';
import type { PengajuanDinasDraft } from '../../hooks/useAddPengajuanDinas';
import FormLampiranEstimasiBiaya from './FormLampiranEstimasiBiaya';

type Logos = { left: string; right: string };

type Attachment = {
  url: string;
  name?: string;
  mime?: string;
};

type Report = {
  summary?: string;
  detail?: string;
};

type Props = {
  logos?: Logos;
  draft: PengajuanDinasDraft | null;

  /** attachments after dinas (proofs) */
  attachments?: Attachment[];

  /** report after dinas */
  report?: Report;

  /**
   * Screen only editable.
   * Print tetap tampil read-only.
   */
  editableNotes?: boolean;
  onChangeReport?: (next: Report) => void;
};

function safeText(v: any) {
  return String(v ?? '').trim();
}

function isPdf(att: Attachment) {
  const u = (att.url || '').toLowerCase();
  const m = (att.mime || '').toLowerCase();
  return m.includes('pdf') || u.endsWith('.pdf') || u.includes('.pdf?');
}

function isImage(att: Attachment) {
  const u = (att.url || '').toLowerCase();
  const m = (att.mime || '').toLowerCase();
  return (
    m.startsWith('image/') ||
    u.endsWith('.png') ||
    u.endsWith('.jpg') ||
    u.endsWith('.jpeg') ||
    u.endsWith('.webp') ||
    u.includes('.png?') ||
    u.includes('.jpg?') ||
    u.includes('.jpeg?') ||
    u.includes('.webp?')
  );
}

export default function FormLampiranDinas({
  logos = { left: '/branding/jkerp-mark.png', right: '/branding/jkerp-mark.png' },
  draft,
  attachments = [],
  report,
}: Props) {
  if (!draft) return null;

  const safeSummary = safeText(report?.summary);
  const safeDetail = safeText(report?.detail);

  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;

  return (
    <div className="print-page pdf-safe mx-auto w-full max-w-[830px] rounded-xl bg-white text-black shadow-sm print:rounded-none print:shadow-none">
      <div className="print-sheet flex min-h-[calc(297mm-24mm)] flex-col p-6 print:p-0">
        {/* === HEADER === */}
        <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center">
          <div className="h-12 w-32">
            <Image
              src={logos.left}
              alt="Logo kiri"
              width={128}
              height={48}
              className="h-12 w-32 object-contain"
              priority
            />
          </div>

          <div className="text-center">
            <div className="text-[12px] font-semibold tracking-wide">JKerp</div>
            <div className="-mt-0.5 text-[10px]">PERUSAHAAN DEMO</div>
          </div>

          <div className="ml-auto h-12 w-32">
            <Image
              src={logos.right}
              alt="Logo kanan"
              width={128}
              height={48}
              className="h-12 w-32 object-contain"
              priority
            />
          </div>
        </div>

        <div className="mb-3 text-[13px] font-semibold underline">LAMPIRAN DINAS</div>

        {/* === Estimasi Biaya === */}
        {draft.needsCashAdvance ? (
          <div className="mb-4">
            <FormLampiranEstimasiBiaya items={draft.advanceItems || []} />
          </div>
        ) : (
          <div className="mb-4 rounded-md p-4 text-[12px]">
            <div className="font-semibold">Lampiran Estimasi Biaya</div>
            <div className="mt-1 text-[11px] text-slate-600">
              Tidak ada (pengajuan tidak membutuhkan biaya).
            </div>
          </div>
        )}

        {/* === ATTACHMENTS AFTER DINAS === */}
        <div className="mb-4 rounded-md p-4">
          <div className="mb-1 text-[12.5px] font-semibold">Lampiran Attachment (After Dinas)</div>
          <div className="text-[11px] text-slate-600">
            Bukti perjalanan / nota / foto / dokumen setelah dinas.
          </div>

          {!hasAttachments ? (
            <div className="mt-3 space-y-2 text-[11px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="border-b border-dotted border-black">
                  &nbsp;
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {attachments.map((att, idx) => {
                const title = safeText(att.name) || `Attachment ${idx + 1}`;
                const url = safeText(att.url);
                if (!url) return null;

                if (isPdf(att)) {
                  return (
                    <div key={`${url}-${idx}`} className="avoid-break rounded-md border p-2">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-[11px] font-semibold">{title}</div>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] underline"
                        >
                          Buka
                        </a>
                      </div>

                      <object
                        data={url}
                        type="application/pdf"
                        className="h-[920px] w-full rounded"
                      >
                        <div className="text-[11px] text-slate-600">
                          PDF tidak bisa ditampilkan. Link:{' '}
                          <span className="break-all underline">{url}</span>
                        </div>
                      </object>
                    </div>
                  );
                }

                if (isImage(att)) {
                  return (
                    <div key={`${url}-${idx}`} className="avoid-break rounded-md border p-2">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-[11px] font-semibold">{title}</div>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] underline"
                        >
                          Buka
                        </a>
                      </div>

                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={title}
                        className="w-full rounded object-contain"
                        style={{ maxHeight: 720 }}
                      />
                    </div>
                  );
                }

                return (
                  <div key={`${url}-${idx}`} className="avoid-break rounded-md border p-2">
                    <div className="mb-1 text-[11px] font-semibold">{title}</div>
                    <div className="text-[11px] break-all text-slate-600">{url}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* === NOTES / REPORT === */}
        <div className="rounded-md p-4">
          <div className="mb-1 text-[12.5px] font-semibold">Laporan Perjalanan Dinas (Notes)</div>
          <div className="text-[11px] text-slate-600">Diisi setelah perjalanan dinas selesai.</div>

          {/* PREVIEW/PRINT */}
          <div className="mt-3 text-[11px]">
            {safeSummary || safeDetail ? (
              // FIX: kalau ada isi, jangan pakai note-lines (biar ga ada garis-garis)
              <div className="rounded-md border border-black/20 p-3">
                {safeSummary ? (
                  <>
                    <div className="text-[11px] font-semibold">Ringkasan</div>
                    <div className="text-[12px] leading-[18px] whitespace-pre-wrap">
                      {safeSummary}
                    </div>
                    <div className="mt-3" />
                  </>
                ) : null}

                {safeDetail ? (
                  <>
                    <div className="text-[11px] font-semibold">Detail</div>
                    <div className="text-[12px] leading-[18px] whitespace-pre-wrap">
                      {safeDetail}
                    </div>
                  </>
                ) : null}
              </div>
            ) : (
              // kalau kosong -> kasih garis dotted untuk nulis manual
              <div className="space-y-2 text-[11px]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="border-b border-dotted border-black">
                    &nbsp;
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="print-footer mt-auto rounded-md bg-black/[0.03] p-3 text-center text-[10px]">
          Dokumen internal · Perusahaan Demo
        </div>
      </div>

      <style jsx global>{`
        @media print {
          .screen-only {
            display: none !important;
          }
          .avoid-break {
            break-inside: avoid-page !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>
    </div>
  );
}
