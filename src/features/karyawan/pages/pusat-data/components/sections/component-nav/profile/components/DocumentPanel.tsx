'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';

export default function DocumentPanel() {
  const rootRef = useRef<HTMLDivElement>(null);

  const {
    user: data,
    userLoading,
    userError,
  } = useGetUserMe() as {
    user: IUser | null;
    userLoading: boolean;
    userError: boolean;
  };

  // ================= ANIMASI =================
  useEffect(() => {
    if (!rootRef.current) return;
    const cards = Array.from(rootRef.current.querySelectorAll<HTMLElement>('[data-anim="card"]'));
    if (cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', stagger: 0.06 }
      );
    }
  }, []);

  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  const documents = data.documents ?? [];

  return (
    <div ref={rootRef} className="relative w-full flex-1 space-y-3 rounded-xl bg-white p-3 sm:p-4">
      <div className="grid gap-3">
        {/* ================= EMPTY STATE ================= */}
        {documents.length === 0 && (
          <Card title="Dokumen">
            <p className="text-sm text-gray-600">Belum ada dokumen.</p>
          </Card>
        )}

        {/* ================= DOCUMENT LIST ================= */}
        {documents.length > 0 && (
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {documents.map((doc) => {
              const borderClass = getBorderClass(doc.document_type);

              return (
                <div
                  key={doc.id}
                  data-anim="card"
                  className={`rounded-xl border ${borderClass} bg-white p-3 shadow-sm ring-1 ring-black/5 sm:p-4`}
                >
                  <div className="space-y-1">
                    {/* Document Type */}
                    <h3 className="text-sm font-semibold text-gray-900 sm:text-base">
                      {doc.document_type || '-'}
                    </h3>

                    {/* Document Number */}
                    <p className="text-xs text-gray-700 sm:text-sm">
                      Nomor: {doc.document_number || '-'}
                    </p>

                    {/* Preview / Link */}
                    {doc.file_url && (
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-medium text-blue-600 hover:underline sm:text-sm"
                      >
                        Lihat File
                      </a>
                    )}

                    {/* Created Date */}
                    <p className="text-xs text-gray-600 sm:text-sm">
                      {doc.created_at ? formatDate(doc.created_at) : '-'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ================= UTIL FUNCTIONS =================
function formatDate(date?: string | null) {
  if (!date) return '—';
  try {
    return new Date(date).toISOString().slice(0, 10);
  } catch {
    return date;
  }
}

// ================= UTILITY COMPONENTS =================
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      data-anim="card"
      className="rounded-xl border border-gray-200/70 bg-white shadow-sm ring-1 ring-black/5"
    >
      <div className="px-4 pt-3">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      </div>
      <div className="px-4 pt-2 pb-4">{children}</div>
    </div>
  );
}

function getBorderClass(documentType?: string | null) {
  switch (documentType) {
    case 'KTP':
      return 'border-ktp';
    case 'NPWP':
      return 'border-npwp';
    case 'BPJS_KESEHATAN':
      return 'border-bpjs-kesehatan';
    case 'BPJS_KETENAGAKERJAAN':
      return 'border-bpjs-ketenagakerjaan';
    case 'SIM':
      return 'border-sim';
    case 'PASSPORT':
      return 'border-passport';
    case 'OTHER':
      return 'border-other';
    default:
      return 'border-default';
  }
}
