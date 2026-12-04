// ui-hris/src/features/absensi/pages/compensation/components/forms/CompensationForm.tsx
'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import useSWR from 'swr';
import {
  Plus,
  Trash2,
  CalendarDays,
  Users2,
  Building2,
  Clock3,
  Save,
  ChevronsUpDown,
  Check,
  Loader2,
  ListChecks,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/utils/utils';
import { fetcher, endpoints } from '@/utils/axios';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

import type { IOffice } from '@/types/company';
import type {
  CompensationBasis,
  CompensationEvent,
  CompensationMemberInput,
  UpsertCompensationEventPayload,
} from '@/types/compensation';

import { useGetAllOffice } from '@/api/company';
import {
  createCompensationEvent,
  editCompensationEvent,
  useGetOneCompensationEvent,
} from '@/api/compensation';

type Mode = 'create' | 'edit';

type MemberDraft = {
  user_id: string;
  event_date: string;
  compensation_date: string;
  basis: CompensationBasis;
  compensated_start_time: string | null;
  note: string;
};

type Props = {
  mode: Mode;
  id?: string;
  initial?: CompensationEvent | null;

  officeOptions?: IOffice[];
  companyId?: string;
  userId?: string;
  role?: string;

  onSuccess?: (result: any) => void;
  onCancel?: () => void;
};

/* ================= helpers ================= */

function uniqSortedDates(dates: string[]) {
  const uniq = Array.from(new Set(dates.filter(Boolean)));
  return uniq.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function isISODate(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function userName(u: any) {
  const full =
    u?.name ||
    u?.full_name ||
    u?.fullname ||
    u?.employee_name ||
    u?.profile?.name ||
    [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
    '';
  return String(full || '').trim();
}

function userNip(u: any) {
  const nip = u?.nip || u?.employee_id || u?.employeeId || u?.nik || null;
  return nip ? String(nip) : null;
}

function userLabel(u: any) {
  const name = userName(u) || String(u?.id ?? '');
  const nip = userNip(u);
  return nip ? `${name} • ${nip}` : name;
}

function flattenMembers(ev?: CompensationEvent | null): MemberDraft[] {
  const members = (ev as any)?.members || [];
  const rows: MemberDraft[] = [];

  members.forEach((m: any) => {
    const userId = String(m.user?.id || m.user_id || '');
    (m.dates || []).forEach((d: any) => {
      rows.push({
        user_id: userId,
        event_date: d.event_date || '',
        compensation_date: d.compensation_date || '',
        basis: (d.basis || 'DAY') as CompensationBasis,
        compensated_start_time: d.compensated_start_time ?? null,
        note: d.note ?? '',
      });
    });
  });

  return rows;
}

function toEventDates(ev?: CompensationEvent | null) {
  const dates = ((ev as any)?.dates || [])
    .map((d: any) => d?.event_date)
    .filter(Boolean) as string[];
  return uniqSortedDates(dates);
}

function buildPayload(input: {
  office_id: string;
  name: string;
  description: string;
  event_dates: string[];
  members: MemberDraft[];
}): UpsertCompensationEventPayload {
  const members: CompensationMemberInput[] = input.members
    .filter((m) => m.user_id && m.event_date && m.compensation_date)
    .map((m) => ({
      user_id: m.user_id,
      event_date: m.event_date,
      compensation_date: m.compensation_date,
      basis: m.basis,
      compensated_start_time: m.compensated_start_time || null,
      note: m.note ? m.note : null,
    }));

  return {
    office_id: input.office_id,
    name: input.name,
    description: input.description ? input.description : null,
    event_dates: input.event_dates,
    members,
  } as UpsertCompensationEventPayload;
}

/* ================= Debounced Inputs (anti-lag) ================= */

type DebouncedHandle = { flush: () => string };

type DebouncedInputProps = Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value: string;
  onCommit: (next: string) => void;
  delay?: number;
};

const DebouncedInput = forwardRef<DebouncedHandle, DebouncedInputProps>(function DebouncedInput(
  { value, onCommit, delay = 200, disabled, ...rest },
  ref
) {
  const [inner, setInner] = useState(value ?? '');
  const focusedRef = useRef(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (focusedRef.current) return;
    setInner(value ?? '');
  }, [value]);

  const commit = useCallback(
    (next: string) => {
      onCommit(next);
    },
    [onCommit]
  );

  const flush = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    commit(inner);
    return inner;
  }, [commit, inner]);

  useImperativeHandle(ref, () => ({ flush }), [flush]);

  useEffect(() => {
    if (disabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commit(inner), delay);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [inner, delay, commit, disabled]);

  return (
    <Input
      {...rest}
      disabled={disabled}
      value={inner}
      onChange={(e) => setInner(e.target.value)}
      onFocus={(e) => {
        focusedRef.current = true;
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        focusedRef.current = false;
        flush();
        rest.onBlur?.(e);
      }}
    />
  );
});

type DebouncedTextareaProps = Omit<React.ComponentProps<typeof Textarea>, 'value' | 'onChange'> & {
  value: string;
  onCommit: (next: string) => void;
  delay?: number;
};

const DebouncedTextarea = forwardRef<DebouncedHandle, DebouncedTextareaProps>(
  function DebouncedTextarea({ value, onCommit, delay = 250, disabled, ...rest }, ref) {
    const [inner, setInner] = useState(value ?? '');
    const focusedRef = useRef(false);
    const timerRef = useRef<any>(null);

    useEffect(() => {
      if (focusedRef.current) return;
      setInner(value ?? '');
    }, [value]);

    const commit = useCallback(
      (next: string) => {
        onCommit(next);
      },
      [onCommit]
    );

    const flush = useCallback(() => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      commit(inner);
      return inner;
    }, [commit, inner]);

    useImperativeHandle(ref, () => ({ flush }), [flush]);

    useEffect(() => {
      if (disabled) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => commit(inner), delay);
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }, [inner, delay, commit, disabled]);

    return (
      <Textarea
        {...rest}
        disabled={disabled}
        value={inner}
        onChange={(e) => setInner(e.target.value)}
        onFocus={(e) => {
          focusedRef.current = true;
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          focusedRef.current = false;
          flush();
          rest.onBlur?.(e);
        }}
      />
    );
  }
);

/* ================= users search (server-side) ================= */

function useUserSearch(params: {
  officeId?: string;
  search?: string;
  perPage?: number;
  enabled?: boolean;
}) {
  const { officeId, search = '', perPage = 50, enabled = true } = params;

  const url = useMemo(() => {
    if (!enabled || !officeId) return null;

    const sp = new URLSearchParams();
    sp.set('page', '1');
    sp.set('per_page', String(perPage));
    sp.set('office_id', officeId);

    const q = search.trim();
    if (q) {
      sp.set('search', q);
      sp.set('q', q);
    }

    return `${endpoints.user.users}?${sp.toString()}`;
  }, [enabled, officeId, search, perPage]);

  const { data, isLoading } = useSWR<any>(url, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });

  return {
    url,
    users: (data?.data || []) as any[],
    usersLoading: !!url && isLoading,
  };
}

type UserMeta = {
  id: string;
  label: string;
  name: string;
  nip?: string | null;
  email?: string | null;
};

function mergeMetaFromUsers(users: any[]) {
  const patch: Record<string, UserMeta> = {};
  (users || []).forEach((u) => {
    const id = String(u?.id ?? '');
    if (!id) return;
    const name = userName(u) || id;
    const nip = userNip(u);
    patch[id] = {
      id,
      label: userLabel(u),
      name,
      nip,
      email: u?.email ? String(u.email) : null,
    };
  });
  return patch;
}

/* ================= Single picker ================= */

const SingleUserPicker = React.memo(function SingleUserPicker({
  officeId,
  value,
  disabled,
  onChange,
  placeholder = 'Pilih user',
  meta,
  onSeenUsers,
}: {
  officeId: string;
  value: string;
  disabled?: boolean;
  onChange: (next: string) => void;
  placeholder?: string;
  meta: Record<string, UserMeta>;
  onSeenUsers: (users: any[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { users, usersLoading } = useUserSearch({
    officeId,
    search: debounced,
    perPage: 50,
    enabled: !!officeId,
  });

  useEffect(() => {
    if (users?.length) onSeenUsers(users);
  }, [users, onSeenUsers]);

  const selectedText = useMemo(() => {
    if (!value) return '';
    return meta[value]?.label || `User #${value}`;
  }, [value, meta]);

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        if (disabled || !officeId) return;
        setOpen(v);
        if (v) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <div
          className={cn(
            'relative flex h-11 w-full items-center gap-2 rounded-2xl border px-3 text-sm',
            'border-black/10 bg-white shadow-sm focus-within:ring-2 focus-within:ring-black/20',
            disabled || !officeId
              ? 'cursor-not-allowed opacity-50'
              : 'cursor-text hover:border-black/30'
          )}
        >
          <input
            readOnly
            disabled={disabled || !officeId}
            className="w-full cursor-text bg-transparent font-medium text-black outline-none placeholder:text-black/40"
            value={selectedText}
            placeholder={officeId ? placeholder : 'Pilih office dulu'}
          />
          {usersLoading ? (
            <Loader2 className="h-4 w-4 animate-spin opacity-60" />
          ) : (
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent
        className="p-0"
        align="start"
        sideOffset={6}
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <Command>
          <CommandInput placeholder="Search nama / NIP…" value={search} onValueChange={setSearch} />
          <CommandEmpty>Data tidak ditemukan</CommandEmpty>

          <CommandGroup>
            <CommandList className="max-h-72">
              {users.map((u) => {
                const id = String(u?.id ?? '');
                if (!id) return null;

                const checked = value === id;
                const label = userLabel(u);
                const nip = userNip(u);

                return (
                  <CommandItem
                    key={id}
                    value={label}
                    onSelect={() => {
                      onChange(id);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn('mr-2 h-4 w-4', checked ? 'opacity-100' : 'opacity-0')} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-black">{label}</div>
                      <div className="mt-0.5 text-xs text-black/50">
                        {nip ? `NIP: ${nip}` : u?.email ? String(u.email) : ''}
                      </div>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandList>
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
});

/* ================= Bulk multi picker ================= */

const BulkMultiUserPicker = React.memo(function BulkMultiUserPicker({
  officeId,
  value,
  disabled,
  onChange,
  meta,
  onSeenUsers,
}: {
  officeId: string;
  value: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
  meta: Record<string, UserMeta>;
  onSeenUsers: (users: any[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { users, usersLoading } = useUserSearch({
    officeId,
    search: debounced,
    perPage: 80,
    enabled: !!officeId,
  });

  useEffect(() => {
    if (users?.length) onSeenUsers(users);
  }, [users, onSeenUsers]);

  const selectedSet = useMemo(() => new Set(value), [value]);

  const visibleIds = useMemo(
    () => (users || []).map((u) => String(u?.id ?? '')).filter(Boolean),
    [users]
  );

  const allVisibleSelected = useMemo(() => {
    if (!visibleIds.length) return false;
    return visibleIds.every((id) => selectedSet.has(id));
  }, [visibleIds, selectedSet]);

  const someVisibleSelected = useMemo(() => {
    if (!visibleIds.length) return false;
    return visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;
  }, [visibleIds, selectedSet, allVisibleSelected]);

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(selectedSet);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      onChange(Array.from(next));
    },
    [selectedSet, onChange]
  );

  const clearAll = useCallback(() => onChange([]), [onChange]);

  const toggleAllVisible = useCallback(() => {
    const next = new Set(selectedSet);
    if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
    else visibleIds.forEach((id) => next.add(id));
    onChange(Array.from(next));
  }, [selectedSet, visibleIds, onChange, allVisibleSelected]);

  const removeOne = useCallback(
    (id: string) => {
      onChange(value.filter((x) => x !== id));
    },
    [value, onChange]
  );

  const masterRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!masterRef.current) return;
    masterRef.current.indeterminate = someVisibleSelected;
  }, [someVisibleSelected]);

  return (
    <div className="space-y-2">
      <Popover
        open={open}
        onOpenChange={(v) => {
          if (disabled || !officeId) return;
          setOpen(v);
          if (v) setSearch('');
        }}
      >
        <PopoverTrigger asChild>
          <div
            className={cn(
              'relative flex min-h-[44px] w-full items-center gap-2 rounded-2xl border px-3 text-sm',
              'border-black/10 bg-white shadow-sm focus-within:ring-2 focus-within:ring-black/20',
              disabled || !officeId
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-text hover:border-black/30'
            )}
          >
            <div className="flex flex-1 flex-wrap gap-2 py-2">
              {value.length ? (
                <>
                  {value.slice(0, 3).map((id) => (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-black/[0.03] px-2 py-1 text-xs font-semibold text-black"
                      title={meta[id]?.label || id}
                    >
                      <span className="max-w-[220px] truncate">
                        {meta[id]?.label || `User #${id}`}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeOne(id);
                        }}
                        className="rounded-full p-0.5 text-black/50 hover:bg-white hover:text-black"
                        aria-label="remove selected"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                  {value.length > 3 ? (
                    <span className="text-xs font-semibold text-black/50">+{value.length - 3}</span>
                  ) : null}
                </>
              ) : (
                <span className="text-black/40">
                  {officeId ? 'Pilih banyak user…' : 'Pilih office dulu'}
                </span>
              )}
            </div>

            {usersLoading ? (
              <Loader2 className="h-4 w-4 animate-spin opacity-60" />
            ) : (
              <ChevronsUpDown className="h-4 w-4 opacity-50" />
            )}
          </div>
        </PopoverTrigger>

        <PopoverContent
          className="p-0"
          align="start"
          sideOffset={6}
          style={{ width: 'var(--radix-popover-trigger-width)' }}
        >
          <Command>
            <CommandInput
              placeholder="Search nama / NIP…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandEmpty>Data tidak ditemukan</CommandEmpty>

            <div className="flex items-center justify-between gap-2 border-b border-black/10 bg-white px-3 py-2">
              <button
                type="button"
                className="flex items-center gap-2 text-xs font-semibold text-black/70"
                onClick={toggleAllVisible}
                disabled={!visibleIds.length}
              >
                <input
                  ref={masterRef}
                  type="checkbox"
                  className="h-4 w-4 accent-black"
                  checked={allVisibleSelected}
                  readOnly
                />
                <span>Pilih hasil terlihat</span>
              </button>

              <button
                type="button"
                className="rounded-lg border border-black/10 px-2 py-1 text-xs font-semibold text-black/70 hover:bg-black/[0.03]"
                onClick={clearAll}
                disabled={!value.length}
              >
                Clear
              </button>
            </div>

            <CommandGroup>
              <CommandList className="max-h-72">
                {users.map((u) => {
                  const id = String(u?.id ?? '');
                  if (!id) return null;

                  const checked = selectedSet.has(id);
                  const label = userLabel(u);
                  const nip = userNip(u);

                  return (
                    <CommandItem key={id} value={label} onSelect={() => toggle(id)}>
                      <div
                        className={cn(
                          'mr-3 flex h-4 w-4 items-center justify-center rounded-[4px] border',
                          checked ? 'border-black bg-black text-white' : 'border-black/30 bg-white'
                        )}
                      >
                        <Check className={cn('h-3 w-3', checked ? 'opacity-100' : 'opacity-0')} />
                      </div>

                      <div className="min-w-0">
                        <div className="truncate font-semibold text-black">{label}</div>
                        <div className="mt-0.5 text-xs text-black/50">
                          {nip ? `NIP: ${nip}` : u?.email ? String(u.email) : ''}
                        </div>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandList>
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-black/50">
          Terpilih: <span className="font-semibold text-black">{value.length}</span>
        </div>

        <Button
          type="button"
          variant="outline-general"
          className="h-9 rounded-2xl px-3"
          onClick={clearAll}
          disabled={disabled || !value.length}
        >
          Clear
        </Button>
      </div>
    </div>
  );
});

/* ================= Member Row (memoized) ================= */

// ✅ FIX UTAMA: reserve tinggi label biar input sejajar meski ada label yang wrap 2 baris
const labelBase =
  'mb-1 flex min-h-[32px] items-end text-xs font-semibold leading-snug text-black/60';

const MemberRow = React.memo(function MemberRow({
  idx,
  m,
  officeId,
  eventDates,
  submitting,
  rounded,
  inputBase,
  userMeta,
  onSeenUsers,
  updateMemberRow,
  removeMemberRow,
}: {
  idx: number;
  m: MemberDraft;
  officeId: string;
  eventDates: string[];
  submitting: boolean;
  rounded: string;
  inputBase: string;
  userMeta: Record<string, UserMeta>;
  onSeenUsers: (users: any[]) => void;
  updateMemberRow: (idx: number, patch: Partial<MemberDraft>) => void;
  removeMemberRow: (idx: number) => void;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-semibold text-black">Anggota #{idx + 1}</div>
        <Button
          type="button"
          variant="outline-general"
          className="h-9 rounded-2xl px-3"
          onClick={() => removeMemberRow(idx)}
          disabled={submitting}
        >
          <Trash2 className="mr-1 h-4 w-4" />
          Hapus
        </Button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="flex flex-col md:col-span-4">
          <label className={labelBase}>User</label>
          <SingleUserPicker
            officeId={officeId}
            value={m.user_id}
            disabled={submitting}
            onChange={(v) => updateMemberRow(idx, { user_id: v })}
            placeholder="Search nama / NIP…"
            meta={userMeta}
            onSeenUsers={onSeenUsers}
          />
          <p className="mt-1 min-h-[14px] text-[11px] font-medium text-black/45">
            Manual row tetap picker (bukan input ID).
          </p>
        </div>

        <div className="flex flex-col md:col-span-2">
          <label className={labelBase}>Event Date</label>
          <Select
            value={m.event_date}
            onValueChange={(v) => updateMemberRow(idx, { event_date: v })}
            disabled={submitting || !eventDates.length}
          >
            <SelectTrigger className={['h-11', rounded, inputBase].join(' ')}>
              <SelectValue placeholder="Pilih tanggal" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              {eventDates.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col md:col-span-2">
          <label className={labelBase}>Compensation Date</label>
          <Input
            type="date"
            value={m.compensation_date}
            onChange={(e) => updateMemberRow(idx, { compensation_date: e.target.value })}
            className={['h-11', rounded, inputBase].join(' ')}
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col md:col-span-2">
          <label className={labelBase}>Basis</label>
          <Select
            value={m.basis}
            onValueChange={(v) => updateMemberRow(idx, { basis: v as CompensationBasis })}
            disabled={submitting}
          >
            <SelectTrigger className={['h-11', rounded, inputBase].join(' ')}>
              <SelectValue placeholder="Basis" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="DAY">DAY</SelectItem>
              <SelectItem value="HOUR">HOUR</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col md:col-span-2">
          <label className={cn(labelBase, 'items-center gap-2')}>
            <Clock3 className="h-3.5 w-3.5 shrink-0" />
            Start Time
          </label>
          <Input
            type="time"
            value={m.compensated_start_time || ''}
            onChange={(e) =>
              updateMemberRow(idx, { compensated_start_time: e.target.value || null })
            }
            className={['h-11', rounded, inputBase].join(' ')}
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col md:col-span-12">
          <label className={labelBase}>Note</label>
          <DebouncedInput
            value={m.note}
            onCommit={(v) => updateMemberRow(idx, { note: v })}
            placeholder="Opsional: catatan kompensasi"
            className={['h-11', rounded, inputBase].join(' ')}
            disabled={submitting}
            delay={250}
          />
        </div>
      </div>
    </div>
  );
});

/* ================= main component ================= */

export default function CompensationForm({
  mode,
  id,
  initial,
  officeOptions,
  companyId,
  userId,
  role,
  onSuccess,
  onCancel,
}: Props) {
  const isEdit = mode === 'edit';

  const { compensationEvent, compensationEventLoading } = useGetOneCompensationEvent(
    isEdit && id && !initial ? id : undefined
  );

  const detail = initial ?? compensationEvent;

  const { office: fetchedOffices, officeLoading: officesLoading } = useGetAllOffice(
    companyId,
    userId,
    role
  );

  const [officeId, setOfficeId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const nameRef = useRef<DebouncedHandle | null>(null);
  const descRef = useRef<DebouncedHandle | null>(null);
  const bulkNoteRef = useRef<DebouncedHandle | null>(null);

  const [eventDates, setEventDates] = useState<string[]>([]);
  const [eventDateInput, setEventDateInput] = useState('');

  const [members, setMembers] = useState<MemberDraft[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [userMeta, setUserMeta] = useState<Record<string, UserMeta>>({});

  const onSeenUsers = useCallback((users: any[]) => {
    setUserMeta((prev) => ({ ...prev, ...mergeMetaFromUsers(users) }));
  }, []);

  const [bulkSelectedUserIds, setBulkSelectedUserIds] = useState<string[]>([]);
  const [bulkEventDate, setBulkEventDate] = useState('');
  const [bulkCompDate, setBulkCompDate] = useState('');
  const [bulkBasis, setBulkBasis] = useState<CompensationBasis>('DAY');
  const [bulkStartTime, setBulkStartTime] = useState<string>('');
  const [bulkNote, setBulkNote] = useState<string>('');
  const [bulkLoadingAll, setBulkLoadingAll] = useState(false);

  useEffect(() => {
    if (!detail) return;

    setOfficeId(String((detail as any)?.office_id || ''));
    setName((detail as any)?.name || '');
    setDescription((detail as any)?.description || '');

    const dates = toEventDates(detail);
    setEventDates(dates);
    setMembers(flattenMembers(detail));

    setBulkEventDate(dates?.[0] || '');
  }, [detail]);

  useEffect(() => {
    setBulkSelectedUserIds([]);
  }, [officeId]);

  const officeSelectItems = useMemo(() => {
    const src = officeOptions ?? fetchedOffices ?? [];
    return (src as any[]).map((o: any) => ({
      value: String(o.id),
      label: o.name,
    }));
  }, [officeOptions, fetchedOffices]);

  const canAddDate = useMemo(
    () => isISODate(eventDateInput) && !eventDates.includes(eventDateInput),
    [eventDateInput, eventDates]
  );

  const addDate = useCallback(() => {
    if (!canAddDate) return;
    setEventDates((prev) => uniqSortedDates([...prev, eventDateInput]));
    setEventDateInput('');
  }, [canAddDate, eventDateInput]);

  const removeDate = useCallback((d: string) => {
    setEventDates((prev) => prev.filter((x) => x !== d));
    setMembers((prev) => prev.filter((m) => m.event_date !== d));
    setBulkEventDate((prev) => (prev === d ? '' : prev));
  }, []);

  const addMemberRow = useCallback(() => {
    const defaultEventDate = eventDates[0] || '';
    setMembers((prev) => [
      ...prev,
      {
        user_id: '',
        event_date: defaultEventDate,
        compensation_date: '',
        basis: 'DAY',
        compensated_start_time: null,
        note: '',
      },
    ]);
  }, [eventDates]);

  const updateMemberRow = useCallback((idx: number, patch: Partial<MemberDraft>) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  }, []);

  const removeMemberRow = useCallback((idx: number) => {
    setMembers((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const buildBulkRows = useCallback(
    (targetEventDate: string) => {
      const ed = targetEventDate;
      return bulkSelectedUserIds.map((uid) => ({
        user_id: uid,
        event_date: ed,
        compensation_date: bulkCompDate,
        basis: bulkBasis,
        compensated_start_time: bulkStartTime ? bulkStartTime : null,
        note: bulkNote,
      }));
    },
    [bulkSelectedUserIds, bulkCompDate, bulkBasis, bulkStartTime, bulkNote]
  );

  const addSelectedUsers = useCallback(() => {
    setFormError('');

    if (!eventDates.length) {
      setFormError('Tambahkan tanggal event dulu sebelum bulk add.');
      return;
    }
    if (!bulkSelectedUserIds.length) {
      setFormError('Pilih minimal 1 user untuk bulk add.');
      return;
    }

    const ed = bulkEventDate || eventDates[0] || '';
    if (!ed) {
      setFormError('Bulk add butuh Event Date.');
      return;
    }
    if (!bulkCompDate || !isISODate(bulkCompDate)) {
      setFormError('Compensation Date harus format YYYY-MM-DD (pakai date input).');
      return;
    }

    setMembers((prev) => {
      const existing = new Set(
        prev.map((m) => `${m.user_id}|${m.event_date}|${m.compensation_date}`)
      );
      const nextRows = buildBulkRows(ed).filter(
        (r) => !existing.has(`${r.user_id}|${r.event_date}|${r.compensation_date}`)
      );
      return [...prev, ...nextRows];
    });

    setBulkSelectedUserIds([]);
  }, [eventDates, bulkSelectedUserIds, bulkEventDate, bulkCompDate, buildBulkRows]);

  const fetchAllUsersInOffice = useCallback(async () => {
    setFormError('');
    if (!officeId) {
      setFormError('Pilih office dulu.');
      return;
    }

    const PER_PAGE = 200;
    const MAX = 5000;

    try {
      setBulkLoadingAll(true);

      const allIds: string[] = [];
      let page = 1;

      const metaPatch: Record<string, UserMeta> = {};

      while (true) {
        const sp = new URLSearchParams();
        sp.set('page', String(page));
        sp.set('per_page', String(PER_PAGE));
        sp.set('office_id', officeId);

        const res: any = await fetcher(`${endpoints.user.users}?${sp.toString()}`);
        const list = (res?.data || []) as any[];

        list.forEach((u) => {
          const id = String(u?.id ?? '');
          if (!id) return;
          allIds.push(id);
          Object.assign(metaPatch, mergeMetaFromUsers([u]));
        });

        if (list.length < PER_PAGE) break;
        if (allIds.length >= MAX) break;
        page += 1;
      }

      setUserMeta((prev) => ({ ...prev, ...metaPatch }));

      const merged = Array.from(new Set([...bulkSelectedUserIds, ...allIds])).slice(0, MAX);
      setBulkSelectedUserIds(merged);
    } catch (e: any) {
      setFormError(e?.message || 'Gagal mengambil semua employee.');
    } finally {
      setBulkLoadingAll(false);
    }
  }, [officeId, bulkSelectedUserIds]);

  const submit = useCallback(async () => {
    setFormError('');

    const latestName = nameRef.current?.flush() ?? name;
    const latestDesc = descRef.current?.flush() ?? description;
    const latestBulkNote = bulkNoteRef.current?.flush() ?? bulkNote;
    if (latestBulkNote !== bulkNote) setBulkNote(latestBulkNote);

    const err = (() => {
      if (!officeId) return 'Office wajib dipilih.';
      if (!latestName.trim()) return 'Nama kompensasi wajib diisi.';
      if (!eventDates.length) return 'Minimal 1 tanggal event wajib ditambahkan.';
      const hasMembers = members.length > 0 || bulkSelectedUserIds.length > 0;
      if (!hasMembers) return 'Minimal 1 anggota wajib ditambahkan (bulk atau manual).';
      return '';
    })();

    if (err) {
      setFormError(err);
      return;
    }

    let finalMembers = [...members];

    if (!finalMembers.length && bulkSelectedUserIds.length) {
      const ed = bulkEventDate || eventDates[0] || '';
      if (!ed) {
        setFormError('Bulk submit butuh Event Date.');
        return;
      }
      if (!bulkCompDate || !isISODate(bulkCompDate)) {
        setFormError('Compensation Date harus format YYYY-MM-DD (pakai date input).');
        return;
      }

      const existing = new Set(
        finalMembers.map((m) => `${m.user_id}|${m.event_date}|${m.compensation_date}`)
      );
      const autoRows = buildBulkRows(ed).filter(
        (r) => !existing.has(`${r.user_id}|${r.event_date}|${r.compensation_date}`)
      );
      finalMembers = [...finalMembers, ...autoRows];
    }

    const payload = buildPayload({
      office_id: officeId,
      name: latestName.trim(),
      description: latestDesc.trim(),
      event_dates: eventDates,
      members: finalMembers,
    });

    try {
      setSubmitting(true);

      const res =
        isEdit && id
          ? await editCompensationEvent(id, payload)
          : await createCompensationEvent(payload);

      if (!res) {
        setFormError('Gagal menyimpan data. Coba lagi.');
        return;
      }

      setMembers(finalMembers);
      onSuccess?.(res);
    } catch (e: any) {
      setFormError(e?.message || 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSubmitting(false);
    }
  }, [
    officeId,
    name,
    description,
    bulkNote,
    eventDates,
    members,
    bulkSelectedUserIds,
    bulkEventDate,
    bulkCompDate,
    buildBulkRows,
    isEdit,
    id,
    onSuccess,
  ]);

  const loading = (isEdit && !detail && compensationEventLoading) || false;

  const inputBase =
    'border border-black/10 bg-white shadow-sm focus-visible:ring-2 focus-visible:ring-black/20';
  const rounded = 'rounded-2xl';

  return (
    <div className="w-full">
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.04] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-white shadow-sm">
                  <CalendarDays className="h-5 w-5 text-black/70" />
                </div>
                <h2 className="truncate text-base font-semibold text-black sm:text-lg">
                  {isEdit ? 'Edit Compensation Event' : 'Tambah Compensation Event'}
                </h2>
              </div>
              <p className="mt-1 text-xs font-medium text-black/50 sm:text-sm">
                Isi informasi event, tanggal, dan anggota. Bulk picker mendukung search nama / NIP.
              </p>
            </div>

            {onCancel && (
              <Button
                type="button"
                variant="outline-general"
                className="h-10 rounded-2xl px-3"
                onClick={onCancel}
                disabled={submitting}
              >
                Batal
              </Button>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-10 rounded-2xl bg-black/10" />
              <div className="h-10 rounded-2xl bg-black/10" />
              <div className="h-28 rounded-2xl bg-black/10" />
              <div className="h-40 rounded-2xl bg-black/10" />
            </div>
          ) : (
            <div className="space-y-6">
              {formError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                  {formError}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-black">
                    <Building2 className="h-4 w-4 text-black/60" />
                    Office <span className="text-rose-600">*</span>
                  </label>

                  <Select
                    value={officeId}
                    onValueChange={(v) => setOfficeId(v)}
                    disabled={submitting || officesLoading}
                  >
                    <SelectTrigger className={['h-11', rounded, inputBase].join(' ')}>
                      <SelectValue
                        placeholder={officesLoading ? 'Memuat office…' : 'Pilih office'}
                      />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      {officeSelectItems.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          <span className="font-medium">{o.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <p className="mt-1 text-xs font-medium text-black/50">
                    Wajib. Ini menentukan scope event kompensasi.
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <label className="mb-1.5 text-sm font-semibold text-black">
                    Nama Event <span className="text-rose-600">*</span>
                  </label>
                  <DebouncedInput
                    ref={nameRef}
                    value={name}
                    onCommit={setName}
                    placeholder="Contoh: Kompensasi Lembur Akhir Tahun"
                    className={['h-11', rounded, inputBase].join(' ')}
                    disabled={submitting}
                    delay={180}
                  />
                </div>

                <div className="lg:col-span-12">
                  <label className="mb-1.5 text-sm font-semibold text-black">Deskripsi</label>
                  <DebouncedTextarea
                    ref={descRef}
                    value={description}
                    onCommit={setDescription}
                    placeholder="Tambahkan deskripsi singkat (opsional)."
                    className={['min-h-[92px]', rounded, inputBase].join(' ')}
                    disabled={submitting}
                    delay={250}
                  />
                </div>
              </div>

              {/* Event dates */}
              <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
                      <CalendarDays className="h-5 w-5 text-black/70" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-black">
                        Tanggal Event <span className="text-rose-600">*</span>
                      </div>
                      <div className="text-xs font-medium text-black/50">
                        Tambahkan satu atau beberapa tanggal event.
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={eventDateInput}
                      onChange={(e) => setEventDateInput(e.target.value)}
                      className={['h-11', rounded, inputBase].join(' ')}
                      disabled={submitting}
                    />
                    <Button
                      type="button"
                      variant="black"
                      onClick={addDate}
                      disabled={submitting || !canAddDate}
                      className="h-11 rounded-2xl"
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Tambah
                    </Button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {eventDates.length ? (
                    eventDates.map((d) => (
                      <div
                        key={d}
                        className="flex items-center gap-2 rounded-full border border-black/10 bg-black/[0.03] px-3 py-1.5 text-sm"
                      >
                        <span className="font-semibold text-black">{d}</span>
                        <button
                          type="button"
                          onClick={() => removeDate(d)}
                          className="rounded-full p-1 text-black/55 transition hover:bg-white hover:text-black"
                          disabled={submitting}
                          aria-label="remove date"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm font-medium text-black/50">
                      Belum ada tanggal event.
                    </div>
                  )}
                </div>
              </div>

              {/* Members + Bulk */}
              <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
                      <Users2 className="h-5 w-5 text-black/70" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-black">Anggota</div>
                      <div className="text-xs font-medium text-black/50">
                        Bulk (gmail-like) atau tambah manual per row.
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline-general"
                    className="h-11 rounded-2xl"
                    onClick={addMemberRow}
                    disabled={submitting}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Tambah Manual Row
                  </Button>
                </div>

                {!eventDates.length ? (
                  <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] px-4 py-3 text-sm font-medium text-black/70">
                    Tambahkan <b>tanggal event</b> dulu supaya field <b>Event Date</b> bisa dipilih.
                  </div>
                ) : null}

                {/* Bulk Action Panel */}
                <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.02] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-white">
                        <ListChecks className="h-5 w-5 text-black/70" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-black">Bulk Add</div>
                        <div className="text-xs font-medium text-black/50">
                          Gmail-like: checkbox list + select visible results + search nama/NIP.
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline-general"
                      className="h-9 rounded-2xl px-3"
                      onClick={fetchAllUsersInOffice}
                      disabled={submitting || bulkLoadingAll || !officeId}
                    >
                      {bulkLoadingAll ? (
                        <>
                          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                          Ambil semua…
                        </>
                      ) : (
                        'Ambil semua employee'
                      )}
                    </Button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <label className={labelBase}>Pilih banyak user</label>
                      <BulkMultiUserPicker
                        officeId={officeId}
                        value={bulkSelectedUserIds}
                        onChange={setBulkSelectedUserIds}
                        disabled={submitting}
                        meta={userMeta}
                        onSeenUsers={onSeenUsers}
                      />
                      <p className="mt-1 text-[11px] font-medium text-black/45">
                        Display chip pakai <b>Nama • NIP</b>. Payload tetap pakai <b>user_id</b>.
                      </p>
                    </div>

                    <div className="flex flex-col lg:col-span-3">
                      <label className={labelBase}>Event Date</label>
                      <Select
                        value={bulkEventDate}
                        onValueChange={setBulkEventDate}
                        disabled={submitting || !eventDates.length}
                      >
                        <SelectTrigger className={['h-11', rounded, inputBase].join(' ')}>
                          <SelectValue
                            placeholder={
                              eventDates.length ? 'Pilih tanggal' : 'Isi tanggal event dulu'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl">
                          {eventDates.map((d) => (
                            <SelectItem key={d} value={d}>
                              {d}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col lg:col-span-3">
                      <label className={labelBase}>Compensation Date</label>
                      <Input
                        type="date"
                        value={bulkCompDate}
                        onChange={(e) => setBulkCompDate(e.target.value)}
                        className={['h-11', rounded, inputBase].join(' ')}
                        disabled={submitting}
                      />
                    </div>

                    <div className="flex flex-col lg:col-span-3">
                      <label className={labelBase}>Basis</label>
                      <Select
                        value={bulkBasis}
                        onValueChange={(v) => setBulkBasis(v as CompensationBasis)}
                        disabled={submitting}
                      >
                        <SelectTrigger className={['h-11', rounded, inputBase].join(' ')}>
                          <SelectValue placeholder="Basis" />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl">
                          <SelectItem value="DAY">DAY</SelectItem>
                          <SelectItem value="HOUR">HOUR</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col lg:col-span-3">
                      <label className={cn(labelBase, 'items-center gap-2')}>
                        <Clock3 className="h-3.5 w-3.5 shrink-0" />
                        Start Time (opsional)
                      </label>
                      <Input
                        type="time"
                        value={bulkStartTime}
                        onChange={(e) => setBulkStartTime(e.target.value)}
                        className={['h-11', rounded, inputBase].join(' ')}
                        disabled={submitting}
                      />
                    </div>

                    <div className="flex flex-col lg:col-span-6">
                      <label className={labelBase}>Note</label>
                      <DebouncedInput
                        ref={bulkNoteRef}
                        value={bulkNote}
                        onCommit={setBulkNote}
                        placeholder="Opsional: catatan bulk"
                        className={['h-11', rounded, inputBase].join(' ')}
                        disabled={submitting}
                        delay={250}
                      />
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end lg:col-span-12">
                      <Button
                        type="button"
                        variant="black"
                        className="h-11 rounded-2xl"
                        onClick={addSelectedUsers}
                        disabled={
                          submitting ||
                          !bulkSelectedUserIds.length ||
                          !eventDates.length ||
                          !bulkCompDate
                        }
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Tambah terpilih
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {members.length ? (
                    members.map((m, idx) => (
                      <MemberRow
                        key={`member-${idx}`}
                        idx={idx}
                        m={m}
                        officeId={officeId}
                        eventDates={eventDates}
                        submitting={submitting}
                        rounded={rounded}
                        inputBase={inputBase}
                        userMeta={userMeta}
                        onSeenUsers={onSeenUsers}
                        updateMemberRow={updateMemberRow}
                        removeMemberRow={removeMemberRow}
                      />
                    ))
                  ) : (
                    <div className="text-sm font-medium text-black/50">Belum ada anggota.</div>
                  )}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {onCancel ? (
                  <Button
                    type="button"
                    variant="outline-general"
                    className="h-11 rounded-2xl"
                    onClick={onCancel}
                    disabled={submitting}
                  >
                    Batal
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="black"
                  onClick={submit}
                  disabled={submitting}
                  className="h-11 rounded-2xl"
                >
                  <Save className="mr-1 h-4 w-4" />
                  {submitting ? 'Menyimpan…' : 'Simpan'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
