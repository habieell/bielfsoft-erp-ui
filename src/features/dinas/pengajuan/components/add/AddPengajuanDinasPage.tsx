// ui-hris/src/features/dinas/pengajuan/components/add/AddPengajuanDinasPage.tsx
'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAddPengajuanDinas } from '../../hooks/useAddPengajuanDinas';
import AddPengajuanDinasForm from './AddPengajuanDinasForm';
import { paths } from '@/routes/paths';

function safeText(v: any) {
  return String(v ?? '').trim();
}

function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

function MobilePreviewCard({ draft }: { draft: any }) {
  const periode =
    safeText(draft?.startDate) && safeText(draft?.endDate)
      ? `${safeText(draft?.startDate)} s/d ${safeText(draft?.endDate)}`
      : safeText(draft?.startDate) || safeText(draft?.endDate) || '-';

  const jam =
    safeText(draft?.startTime) && safeText(draft?.endTime)
      ? `${safeText(draft?.startTime)} s/d ${safeText(draft?.endTime)}`
      : safeText(draft?.startTime) || safeText(draft?.endTime) || '-';

  const hasAdvance = !!draft?.needsCashAdvance;
  const items = Array.isArray(draft?.advanceItems) ? draft.advanceItems : [];
  const total = Number(draft?.grandTotal || 0);

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold text-black">Ringkasan Pengajuan</div>
          <div className="text-xs font-medium text-black/45">
            Form cetak disembunyikan di mobile.
          </div>
        </div>

        <Badge variant="outline" size="small">
          {safeText(draft?.typeName) || '-'}
        </Badge>
      </div>

      <div className="mt-4 grid gap-2">
        <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3">
          <div className="text-[11px] font-semibold text-black/45">Periode</div>
          <div className="mt-1 text-sm font-semibold text-black">{periode}</div>
          <div className="mt-0.5 text-xs font-medium text-black/55">Jam: {jam}</div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/10 bg-white p-3">
            <div className="text-[11px] font-semibold text-black/45">Tujuan</div>
            <div className="mt-1 line-clamp-2 text-sm font-semibold text-black">
              {safeText(draft?.destination) || '-'}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-3">
            <div className="text-[11px] font-semibold text-black/45">PIC & Member</div>
            <div className="mt-1 line-clamp-2 text-sm font-semibold text-black">
              {safeText(draft?.assigneeNames) || safeText(draft?.picName) || '-'}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold text-black/45">Biaya</div>
            <Badge variant={hasAdvance ? ('green' as any) : ('outline' as any)} size="small">
              {hasAdvance ? 'Butuh biaya' : 'Tidak butuh'}
            </Badge>
          </div>

          <div className="mt-2 text-sm font-semibold text-black">
            Total: {hasAdvance ? fmtIDR(total) : '-'}
          </div>

          {hasAdvance ? (
            <div className="mt-1 text-xs font-medium text-black/55">
              Items: <b className="text-black">{items.length}</b>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-3">
          <div className="text-[11px] font-semibold text-black/45">Catatan</div>
          <div className="mt-1 text-sm font-semibold text-black">
            {safeText(draft?.note) || '-'}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function AddPengajuanDinasPage() {
  const router = useRouter();
  const alert = useAlert();

  const { phase, submitting, error, message, draft, handleSubmit, handlePreviewChange } =
    useAddPengajuanDinas();

  const handleBack = useCallback(() => router.back(), [router]);

  const handledRef = useRef<'success' | 'error' | null>(null);

  useEffect(() => {
    if (phase === 'success') {
      if (handledRef.current === 'success') return;
      handledRef.current = 'success';

      alert.success(message || 'Pengajuan dinas berhasil dibuat');
      router.push(paths.dinas.pengajuanDinas);
      return;
    }

    if (phase === 'error') {
      if (handledRef.current === 'error') return;
      handledRef.current = 'error';

      alert.error(error || 'Gagal submit pengajuan dinas');
      return;
    }

    handledRef.current = null;
  }, [phase, message, error, router, alert]);

  const hasDraft = useMemo(() => !!draft, [draft]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* Header */}
      <div className="print-hidden flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold sm:text-xl">Pengajuan Dinas Baru</h1>
          <p className="text-sm font-medium text-black/45">Isi Form Pengajuan Dinas</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline-general" size="small" onClick={handleBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
        </div>
      </div>

      {/* FORM */}
      <Card className="print-hidden rounded-3xl border border-black/10 bg-white p-4 shadow-sm sm:p-6">
        <AddPengajuanDinasForm
          submitting={submitting}
          error={phase === 'error' ? error : null}
          message={phase === 'success' ? message : null}
          onSubmit={handleSubmit}
          onPreviewChange={handlePreviewChange}
        />
      </Card>

      {/* MOBILE preview (hide form cetak) */}
      <div className="print-hidden md:hidden">
        {hasDraft ? (
          <MobilePreviewCard draft={draft} />
        ) : (
          <Card className="rounded-3xl border border-black/10 bg-white p-4 text-sm font-medium text-black/60 shadow-sm">
            Ringkasan akan muncul setelah form terisi.
          </Card>
        )}
      </div>

      {/* DESKTOP screen + PRINT: Form cetak tampil (hidden di mobile) */}
      <Card className="hidden rounded-3xl border border-black/10 bg-white p-0 shadow-sm md:block print:block">
        <div className="bg-white px-4 py-6 sm:px-10 sm:py-10"></div>
      </Card>

      <div className="print-hidden text-xs font-medium text-black/45">
        <span>Butuh cek pengajuan sebelumnya? </span>
        <Link href="/dinas/pengajuan" className="text-danger font-semibold underline">
          Lihat daftar pengajuan dinas
        </Link>
      </div>
    </div>
  );
}
