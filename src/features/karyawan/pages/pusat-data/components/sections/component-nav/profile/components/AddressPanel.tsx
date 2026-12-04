'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';

export default function AddressPanel() {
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

  // ================= LOAD STATE =================
  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  const addresses = data.addresses ?? [];

  return (
    <div ref={rootRef} className="relative w-full flex-1 space-y-2 rounded-xl bg-white p-4">
      <div className="grid gap-3">
        {/* ================= HEADER ================= */}
        {/* <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900">Address</h2>
                    <Button variant="outline" size="small">
                        <Link href={toEdit(data.id)} className="flex items-center gap-1">
                            <Pencil size={16} />
                            Edit
                        </Link>
                    </Button>
                </div> */}

        {/* ================= ADDRESS LIST ================= */}
        <div className="grid gap-6">
          {addresses.length === 0 && (
            <Card title="Alamat">
              <p className="text-sm text-gray-600">Belum ada alamat.</p>
            </Card>
          )}

          {addresses.map((addr) => (
            <Card
              key={addr.id}
              title={addr.address_type ? `Alamat (${addr.address_type})` : 'Alamat'}
            >
              <KVGrid>
                <KV label="Jenis Alamat" value={addr.address_type} />
                <KV label="Jalan" value={addr.street} />
                <KV label="RT" value={addr.rt} />
                <KV label="RW" value={addr.rw} />
                <KV label="Kelurahan" value={addr.village} />
                <KV label="Kecamatan" value={addr.sub_district} />
                <KV label="Kota" value={addr.city} />
                <KV label="Provinsi" value={addr.province} />
                <KV label="Negara" value={addr.country} />
                <KV label="Kode Pos" value={addr.postal_code} />
              </KVGrid>
            </Card>
          ))}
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
