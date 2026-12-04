// src/features/karyawan/pages/pusat-data/components/sections/component-nav/profile/components/AboutPanel.tsx

'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';
import { formatDateLong } from '@/utils/datetime';

export default function AboutPanel() {
  const photoRef = useRef<HTMLDivElement>(null);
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

  const fullName = `${data?.first_name || ''} ${data?.last_name || ''}`.trim();

  // ================= ANIMASI =================
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    if (photoRef.current) {
      gsap.fromTo(
        photoRef.current,
        { opacity: 0, scale: 0.94, y: 8 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'power2.out' }
      );
    }

    if (rootRef.current) {
      const cards = Array.from(rootRef.current.querySelectorAll<HTMLElement>('[data-anim="card"]'));
      if (cards.length) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', stagger: 0.06 }
        );
      }
    }
  }, []);

  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  return (
    <div ref={rootRef} className="relative w-full flex-1 space-y-4 rounded-xl bg-white p-3 sm:p-4">
      <div className="grid gap-4 sm:gap-6">
        <Card title="Identitas Utama">
          <KVGrid>
            <KV label="NIP" value={data.nip} />
            <KV label="Nama Lengkap" value={fullName} />
            <KV label="Jenis Kelamin" value={data.gender} />
            <KV label="Tempat Lahir" value={data.birth_place} />
            <KV
              label="Tanggal Lahir"
              value={data.birth_date ? formatDateLong(data.birth_date) : '-'}
            />
            <KV label="Golongan Darah" value={data.blood_type || '-'} />
            <KV label="Tinggi / Berat" value={formatTB(data.height, data.weight)} />
          </KVGrid>
        </Card>

        <Card title="Informasi Akses">
          <KVGrid>
            <KV label="Email" value={data.auth.email} />
            <KV label="Status" value={data.auth.role} />
          </KVGrid>
        </Card>
      </div>
    </div>
  );
}

// ================= UTILITY COMPONENTS =================

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      data-anim="card"
      className="rounded-2xl border border-gray-200/70 bg-white shadow-sm ring-1 ring-black/5"
    >
      <div className="px-4 pt-3 sm:px-5 sm:pt-4">
        <h3 className="text-sm font-semibold tracking-tight text-gray-800 sm:text-base">{title}</h3>
      </div>
      <div className="px-3 pt-3 pb-4 sm:px-5 sm:pt-3 sm:pb-5">{children}</div>
    </div>
  );
}

function KVGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function KV({ label, value }: { label: string; value?: string | number | null }) {
  const show = value !== undefined && value !== null && value !== '';

  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2.5 shadow-sm sm:bg-transparent sm:p-0 sm:shadow-none">
      <div className="text-[11px] font-medium text-black sm:text-[12px]">{label}</div>
      <div className="mt-0.5 text-sm font-semibold break-words text-gray-900">
        {show ? value : '—'}
      </div>
    </div>
  );
}

function formatTB(tb?: number | null, bb?: number | null) {
  if (!tb && !bb) return '—';
  return `${tb ?? '-'} cm / ${bb ?? '-'} kg`;
}
