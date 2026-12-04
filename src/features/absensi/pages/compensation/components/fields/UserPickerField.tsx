// ui-hris/src/features/absensi/pages/compensation/components/fields/UserPickerField.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';

import { cn } from '@/utils/utils';
import { fetcher, endpoints } from '@/utils/axios';
import type { IUser } from '@/types/employee';
import { useGetOneUser } from '@/api/employee';

type Props = {
  value?: string;
  officeId?: string;
  disabled?: boolean;
  onChange: (userId: string) => void;
};

function userLabel(u: IUser | null) {
  if (!u) return '';
  const name =
    (u as any)?.name || [u.first_name, u.last_name].filter(Boolean).join(' ') || String(u.id);
  const nip = (u as any)?.nip ? ` • ${(u as any).nip}` : '';
  return `${name}${nip}`;
}

export default function UserPickerField({ value, officeId, disabled, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  // debounce supaya gak spam request
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // fetch selected user biar label tetep kebaca walau list search berubah
  const { user: selectedUser, userLoading: selectedLoading } = useGetOneUser(
    value ? String(value) : undefined
  );

  const url = useMemo(() => {
    if (!officeId) return null;

    const sp = new URLSearchParams();
    sp.set('page', '1');
    sp.set('per_page', '50');
    sp.set('office_id', officeId);

    if (debounced) {
      sp.set('search', debounced);
      sp.set('q', debounced);
    }

    return `${endpoints.user.users}?${sp.toString()}`;
  }, [officeId, debounced]);

  const { data, isLoading } = useSWR<{ data: IUser[] }>(url, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });

  const items = useMemo(() => (data?.data || []) as IUser[], [data]);

  const selectedLabelText = value ? userLabel(selectedUser as any) : '';

  const isDisabled = disabled || !officeId;

  return (
    <Popover open={open} onOpenChange={(v) => !isDisabled && setOpen(v)}>
      <PopoverTrigger asChild>
        <div
          className={cn(
            'relative flex h-11 w-full items-center rounded-xl border px-3 text-sm',
            'border-black/10 bg-white',
            isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-text hover:border-black/30'
          )}
        >
          <input
            readOnly
            disabled={isDisabled}
            className="w-full bg-transparent outline-none placeholder:text-black/40"
            value={selectedLabelText}
            placeholder={!officeId ? 'Pilih office dulu' : 'Pilih user'}
          />
          {(isLoading || selectedLoading) && !isDisabled ? (
            <Loader2 className="ml-2 h-4 w-4 animate-spin opacity-60" />
          ) : (
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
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
          <CommandInput placeholder="Cari nama / NIP" value={search} onValueChange={setSearch} />
          <CommandEmpty>Data tidak ditemukan</CommandEmpty>

          <CommandGroup>
            <CommandList className="max-h-60">
              {items.map((u) => {
                const id = String(u.id);
                return (
                  <CommandItem
                    key={id}
                    value={userLabel(u)}
                    onSelect={() => {
                      onChange(id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn('mr-2 h-4 w-4', value === id ? 'opacity-100' : 'opacity-0')}
                    />
                    {userLabel(u)}
                  </CommandItem>
                );
              })}
            </CommandList>
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
