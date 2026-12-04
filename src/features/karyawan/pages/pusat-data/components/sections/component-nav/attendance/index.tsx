// src/features/karyawan/pages/pusat-data/components/sections/component-nav/attendance/index.tsx

'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';

export default function AttendancePanel() {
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

  // ================= GET TAB DARI URL =================
  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  return (
    <div ref={rootRef} className="relative p-2">
      {/* === WRAPPER FLEX KIRI-KANAN === */}
      <div className="flex w-full gap-6">
        {/* <SideNavigationTabs
        tabs={Tabs}
        defaultKey="about"
        onTabChange={setActiveTab}
      />
      <div className="flex-1 min-w-0">
        {activeTab === 'workSchedule' && <WorkSchedulePanel dataId={dataId} />}
      </div> */}
        <Card title="Absensi">
          <KVGrid>
            <KV label="Jam Kerja" value={data.work_schedule?.name} />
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
      <div className="px-5 pt-4">
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      </div>
      <div className="px-5 pt-3 pb-5">{children}</div>
    </div>
  );
}

function KVGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function KV({ label, value }: { label: string; value?: string | number | null }) {
  const show = value !== undefined && value !== null && value !== '';
  return (
    <div className="text-sm">
      <div className="text-[12px] font-medium text-gray-500">{label}</div>
      <div className="mt-0.5 font-medium text-gray-900">{show ? value : '—'}</div>
    </div>
  );
}
