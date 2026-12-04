'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';

export default function EducationPanel() {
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

  const educations = data.educations ?? [];

  return (
    <div ref={rootRef} className="relative w-full flex-1 space-y-3 rounded-xl bg-white p-3 sm:p-4">
      <div className="grid gap-3">
        {/* ================= EMPTY STATE ================= */}
        {educations.length === 0 && (
          <Card title="Pendidikan">
            <p className="text-sm text-gray-600">Belum ada data pendidikan.</p>
          </Card>
        )}

        {/* ================= EDUCATION LIST ================= */}
        {educations.length > 0 && (
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {educations.map((edu) => (
              <div
                key={edu.id}
                data-anim="card"
                className="rounded-xl border border-gray-200/70 bg-white p-3 shadow-sm ring-1 ring-black/5 sm:p-4"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold sm:text-base">
                    {edu.institution_name || '-'}
                  </h3>

                  <p className="text-xs text-gray-700 sm:text-sm">
                    {edu.level} • {edu.major}
                    {edu.title ? ` (${edu.title})` : ''}
                  </p>

                  <p className="text-xs text-gray-600 sm:text-sm">
                    {edu.entry_year ? formatDate(edu.entry_year) : '-'} —{' '}
                    {edu.graduation_year ? formatDate(edu.graduation_year) : '-'}
                    {edu.grade ? ` • IPK: ${edu.grade}` : ''}
                  </p>
                </div>
              </div>
            ))}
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
