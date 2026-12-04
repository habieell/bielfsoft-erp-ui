// ui-hris/src/features/perusahaan/pages/ringkasan-perusahaan/components/sections/AdminSection.tsx
'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';

import type { ICompany, CreateCompanyForm } from '@/types/company';
import { useGetAllCompany, createCompany, deleteCompany } from '@/api/company';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { usePermission } from '@/auth/permission/use-permission';

import { encodeId } from '@/utils/encode';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import ModalForm from '@/components/ui/modal-form';
import AddPerusahaanSection from './AddPerusahaanSection';

import {
  Plus,
  Eye,
  Trash,
  Search,
  X,
  Building2,
  Globe,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  ShieldOff,
  ChevronDown,
} from 'lucide-react';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

/* ───────────────── helpers ───────────────── */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function upper(v?: string | null) {
  return safeText(v).toUpperCase();
}

function safeUrl(v: any) {
  const s = safeText(v);
  return s && s !== 'undefined' && s !== 'null' ? s : '';
}

function safeId(v: any) {
  const s = safeText(v);
  return s && s !== 'undefined' && s !== 'null' ? s : '';
}

function shortDomain(url?: string) {
  const u = safeText(url);
  if (!u) return '-';
  try {
    const withProto = u.startsWith('http') ? u : `https://${u}`;
    const parsed = new URL(withProto);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
}

function getCompanyStatusBadge(status?: string | null) {
  const v = upper(status || 'ACTIVE');
  if (v === 'ACTIVE') return { variant: 'success' as const, label: 'ACTIVE', icon: ShieldCheck };
  if (v === 'INACTIVE') return { variant: 'danger' as const, label: 'INACTIVE', icon: ShieldOff };
  return { variant: 'outline' as const, label: v || 'UNKNOWN', icon: ShieldOff };
}

function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n));
}

/* ───────────────── UI atoms ───────────────── */

function StatPill({ label, value }: { label: string; value: React.ReactNode }) {
  // IMPORTANT:
  // - min-w-0 + overflow-hidden fixes "grid item can't shrink" issue
  // - nested min-w-0 ensures truncate works inside flex rows
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="mt-0.5 min-w-0 text-[13px] font-semibold text-black">
        <div className="min-w-0">{value}</div>
      </div>
    </div>
  );
}

function SkeletonCompanyCard() {
  return (
    <Card className="min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="h-11 w-11 animate-pulse rounded-2xl bg-black/10" />
        <div className="min-w-0 flex-1">
          <div className="h-4 w-44 animate-pulse rounded bg-black/10" />
          <div className="mt-2 h-3 w-28 animate-pulse rounded bg-black/10" />
        </div>
        <div className="h-6 w-24 animate-pulse rounded-full bg-black/10" />
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
          <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
          <div className="col-span-2 h-14 animate-pulse rounded-2xl bg-black/10" />
          <div className="col-span-2 h-14 animate-pulse rounded-2xl bg-black/10" />
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <div className="h-10 w-28 animate-pulse rounded-2xl bg-black/10" />
          <div className="h-10 w-28 animate-pulse rounded-2xl bg-black/10" />
        </div>
      </div>
    </Card>
  );
}

/* ───────────────── Card ───────────────── */

function CompanyCard({
  company,
  detailHref,
  onOpenDetail,
  onDelete,
  canDelete,
}: {
  company: ICompany;
  detailHref: string;
  onOpenDetail: () => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const logo = safeUrl((company as any)?.logo_url);
  const name = safeText((company as any)?.name) || '—';
  const industry = safeText((company as any)?.industry) || 'Industri tidak diketahui';
  const description = safeText((company as any)?.description) || '—';
  const year = safeText((company as any)?.foundation_year) || '-';
  const website = safeText((company as any)?.website_url) || '';
  const websiteLabel = website ? shortDomain(website) : '-';

  const { variant, label, icon: Icon } = getCompanyStatusBadge((company as any)?.status);

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onOpenDetail}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      className="group relative min-w-0 cursor-pointer overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)] focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none"
    >
      {/* premium gradient strip */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500" />

      {/* header */}
      <div className="flex min-w-0 items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <Image
            src={logo || '/images/avatar.svg'}
            alt={name}
            fill
            sizes="44px"
            className="object-contain p-1.5"
            priority={false}
          />
        </div>

        {/* flex-1 + min-w-0 is mandatory for truncate to actually work */}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold text-black">{name}</div>

          <div className="mt-0.5 flex min-w-0 items-center gap-2 text-[11px] font-medium text-black/45">
            <span className="inline-flex min-w-0 items-center gap-1">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{industry}</span>
            </span>
          </div>
        </div>

        <div className="ml-auto shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-semibold text-black/70 shadow-sm">
            <Icon className="h-3.5 w-3.5" />
            <span
              className={
                variant === 'danger'
                  ? 'text-rose-700'
                  : variant === 'success'
                    ? 'text-emerald-700'
                    : ''
              }
            >
              {label}
            </span>
          </div>
        </div>
      </div>

      {/* body */}
      <div className="space-y-3 p-4">
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <StatPill
            label="Tahun Berdiri"
            value={
              <div className="flex min-w-0 items-center gap-1.5">
                <CalendarDays className="h-4 w-4 shrink-0 text-black/50" />
                <span className="truncate">{year}</span>
              </div>
            }
          />

          <StatPill
            label="Website"
            value={
              <div className="flex min-w-0 items-center gap-1.5" title={website || websiteLabel}>
                <Globe className="h-4 w-4 shrink-0 text-black/50" />
                <span className="truncate">{websiteLabel}</span>
              </div>
            }
          />

          <div className="col-span-2 min-w-0">
            <StatPill
              label="Deskripsi"
              value={<span className="line-clamp-2 break-words text-black">{description}</span>}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            size="small"
            variant="outline-general"
            className="rounded-2xl"
            asChild
            onClick={(e) => e.stopPropagation()}
          >
            <Link href={detailHref}>
              <Eye className="mr-2 h-4 w-4" />
              Detail
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>

          {canDelete && (
            <Button
              size="small"
              variant="destructive"
              className="rounded-2xl"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <Trash className="mr-2 h-4 w-4" />
              Hapus
            </Button>
          )}
        </div>
      </div>

      {/* hover glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity group-hover:opacity-100"
        style={{
          boxShadow: '0 0 0 1px rgba(99,102,241,.14), 0 20px 60px -30px rgba(99,102,241,.30)',
        }}
      />
    </Card>
  );
}

/* ───────────────── page ───────────────── */

export default function PerusahaanPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateCompanyForm | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const alert = useAlert();
  const { canCreate, canDelete } = usePermission();
  const canDeleteCompany = canDelete('COMPANY');

  const [submitting, setSubmitting] = useState(false);

  const {
    company: companies,
    companyError,
    companyLoading,
  }: {
    company: ICompany[];
    companyError: Error | undefined;
    companyLoading: boolean;
  } = useGetAllCompany();

  /* ───────── filters + pagination (client side) ───────── */

  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string>('ALL');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(9);

  const canClear = !!q.trim() || status !== 'ALL';

  const filtered = useMemo(() => {
    const list = Array.isArray(companies) ? companies : [];
    const s = q.trim().toLowerCase();
    const st = upper(status);

    const byStatus = st === 'ALL' ? list : list.filter((c: any) => upper(c?.status) === st);
    if (!s) return byStatus;

    return byStatus.filter((c: any) => {
      const name = safeText(c?.name).toLowerCase();
      const ind = safeText(c?.industry).toLowerCase();
      const desc = safeText(c?.description).toLowerCase();
      const web = safeText(c?.website_url).toLowerCase();
      return name.includes(s) || ind.includes(s) || desc.includes(s) || web.includes(s);
    });
  }, [companies, q, status]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  useEffect(() => {
    setPage((p) => clamp(p, 1, totalPages));
  }, [totalPages]);

  const paged = useMemo(() => {
    const start = (page - 1) * perPage;
    const end = start + perPage;
    return filtered.slice(start, end);
  }, [filtered, page, perPage]);

  /* ───────── URL detail ───────── */

  const toDetail = useCallback(
    (id: string) => {
      const encoded = encodeId(id);
      return `${pathname.replace(/\/$/, '')}/${encoded}`;
    },
    [pathname]
  );

  /* ───────── actions ───────── */

  const handleSubmit = async () => {
    if (!formData) return alert.error('Form masih kosong!');
    if (!formData.name || !formData.description)
      return alert.error('Nama dan deskripsi wajib diisi!');

    alert.confirm('Yakin ingin menambahkan perusahaan ini?', async () => {
      try {
        setSubmitting(true);

        const payload: Partial<CreateCompanyForm> & { photoFile?: File | null } = {
          name: formData.name,
          description: formData.description,
          foundation_year: formData.foundation_year,
          website_url: formData.website_url,
          industry: formData.industry,
          status: formData.status,
          photoFile: (formData as any).logoFile,
        };

        const res = await createCompany(payload);

        if (res) {
          alert.success('Perusahaan berhasil ditambahkan!');
          setFormData(null);
          setIsModalOpen(false);
        } else {
          alert.error('Gagal menambahkan perusahaan. Coba lagi.');
        }
      } catch (err) {
        console.error(err);
        alert.error('Terjadi kesalahan. Coba lagi.');
      } finally {
        setSubmitting(false);
      }
    });
  };

  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteCompany(id);
      if ((res as any)?.success) {
        alert.success('Perusahaan berhasil dihapus!');
      } else {
        alert.error((res as any)?.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Perusahaan</h2>
          <p className="text-sm font-medium text-black/50">
            Ringkasan entitas & cabang — klik kartu untuk melihat detail.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
              <div className="text-[11px] font-semibold text-black/45">Total</div>
              <div className="mt-0.5 text-[13px] font-semibold text-black">
                {companyLoading ? '—' : total}
              </div>
            </div>
          </div>

          {canCreate('COMPANY') && (
            <Button
              onClick={() => setIsModalOpen(true)}
              variant="black"
              className="h-10 rounded-2xl"
              disabled={submitting}
            >
              <Plus size={14} className="mr-2 text-white" />
              Tambah Perusahaan
            </Button>
          )}
        </div>
      </div>

      {/* Filter bar (premium) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari perusahaan</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama / industri / website / deskripsi…"
                className="h-10 w-full rounded-2xl border border-black/10 pr-10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
              {q ? (
                <button
                  type="button"
                  onClick={() => {
                    setQ('');
                    setPage(1);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xl p-2 text-black/50 hover:bg-black/[0.04]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:justify-end">
            {/* Status */}
            <div className="space-y-1 lg:w-56">
              <div className="text-sm font-semibold text-black/70">Status</div>
              <Select
                value={status}
                onValueChange={(val) => {
                  setStatus(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua status</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Per page */}
            <div className="space-y-1 lg:w-44">
              <div className="text-sm font-semibold text-black/70">Per halaman</div>
              <Select
                value={String(perPage)}
                onValueChange={(val) => {
                  setPerPage(Number(val) || 9);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="9 / halaman" />
                </SelectTrigger>
                <SelectContent>
                  {[6, 9, 12, 24].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} / halaman
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Clear */}
            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              disabled={!canClear}
              onClick={() => {
                setQ('');
                setStatus('ALL');
                setPage(1);
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Error state */}
      {companyError && !companyLoading && (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Terjadi kesalahan saat memuat data perusahaan.
        </Card>
      )}

      {/* Content */}
      {companyLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCompanyCard key={i} />
          ))}
        </div>
      ) : paged.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ChevronDown className="h-4 w-4 text-black/50" />
          </span>
          Tidak ada perusahaan yang cocok dengan filter.
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {paged.map((c) => {
            const id = safeId((c as any)?.id);
            const href = id ? toDetail(id) : '#';
            return (
              <CompanyCard
                key={id || `${(c as any)?.name}-${Math.random()}`}
                company={c}
                detailHref={href}
                canDelete={canDeleteCompany}
                onOpenDetail={() => {
                  if (!id) return;
                  router.push(href);
                }}
                onDelete={() => {
                  if (!id) return;
                  handleDelete(id, safeText((c as any)?.name) || 'Perusahaan');
                }}
              />
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!companyLoading && totalPages > 1 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-black/55">
            Halaman <span className="font-semibold text-black">{page}</span> dari{' '}
            <span className="font-semibold text-black">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Modal */}
      <ModalForm
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        title="Tambah Perusahaan"
      >
        <AddPerusahaanSection onChange={setFormData} />
      </ModalForm>
    </div>
  );
}
