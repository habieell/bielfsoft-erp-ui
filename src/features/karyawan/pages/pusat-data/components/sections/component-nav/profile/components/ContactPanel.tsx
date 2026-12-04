'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';

export default function ContactPanel() {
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

  // ================= LOAD STATE =================
  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  const contacts = data.contacts ?? null;

  return (
    <div ref={rootRef} className="relative w-full flex-1 space-y-2 rounded-xl bg-white p-4">
      <div className="grid gap-3">
        <div className="grid gap-6">
          {/* ================= EMPTY STATE ================= */}
          {!contacts && (
            <Card title="Contact Information">
              <p className="text-sm text-gray-600">Belum ada data kontak.</p>
            </Card>
          )}

          {/* ================= CONTACT DATA ================= */}
          {contacts && (
            <Card title="Contact Information">
              <KVGrid>
                <KV label="Primary Email" value={contacts.primary_mail} />
                <KV label="Secondary Email" value={contacts.secondary_mail} />
                <KV label="Primary Phone" value={contacts.primary_phone} />
                <KV label="Secondary Phone" value={contacts.secondary_phone} />
                <KV label="Home Phone" value={contacts.home_phone} />
                <KV label="Emergency Contact 1" value={contacts.emergency_contact_1} />
                <KV label="Emergency Contact 2" value={contacts.emergency_contact_2} />
                <KV label="Emergency Contact 3" value={contacts.emergency_contact_3} />
              </KVGrid>
            </Card>
          )}
        </div>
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
      <div className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900">
        {show ? value : '—'}
      </div>
    </div>
  );
}
