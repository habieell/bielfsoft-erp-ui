'use client';

import React, { useEffect, useRef } from 'react';
import { useGetUserById } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import gsap from 'gsap';
import Link from 'next/link';
import { encodeId } from '@/utils/encode';
import { paths } from '@/routes/paths';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  dataId: string;
}

export default function AdminAboutPanel({ dataId }: Props) {
  const photoRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { canEdit } = usePermission();
  const toEdit = (id: string) => {
    const encoded = encodeId(id);
    return `${paths.karyawan.pusatData.edit}/${encoded}`;
  };

  const {
    user: data,
    userLoading,
    userError,
  } = useGetUserById(dataId) as {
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

  // ================= GET TAB DARI URL =================

  if (userLoading) return <Skeleton className="h-80 w-full" />;

  if (userError || !data) return <div>Data tidak ditemukan</div>;

  return (
    <div ref={rootRef} className="relative mx-4 space-y-4 p-2">
      <div className="grid gap-10">
        {/* ================= INFORMASI DASAR ================= */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Informasi Dasar</h2>
          {canEdit('PUSAT_DATA') && (
            <Button variant="outline-general" size="small">
              <Link href={toEdit(data.id)} className="flex items-center gap-1">
                <Pencil size={16} />
                Edit
              </Link>
            </Button>
          )}
        </div>

        <div className="grid gap-6">
          <Card title="Identitas Utama">
            <KVGrid>
              <KV label="NIP" value={data.nip} />
              <KV label="Nama Lengkap" value={fullName} />
              <KV label="Jenis Kelamin" value={data.gender} />
              <KV label="Tempat Lahir" value={data.birth_place} />
              <KV
                label="Tanggal Lahir"
                value={data.birth_date ? formatTanggal(data.birth_date) : '-'}
              />
              <KV label="Golongan Darah" value={data.blood_type || '-'} />
              <KV label="Tinggi / Berat" value={formatTB(data.height, data.weight)} />
            </KVGrid>
          </Card>

          <Card title="Informasi Akses ">
            <KVGrid>
              <KV label="Email" value={data.auth.email} />
              <KV label="status" value={data.auth.role} />
            </KVGrid>
          </Card>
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

function formatTB(tb?: number | null, bb?: number | null) {
  if (!tb && !bb) return '—';
  return `${tb ?? '-'} cm / ${bb ?? '-'} kg`;
}

function formatTanggal(dateString?: string | null) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}
