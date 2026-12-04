'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { ChevronsUpDown, Search } from 'lucide-react';

export type PickerEmployee = {
  id: string;
  name: string;
  avatar?: string;
  division?: string;
  department?: string;
};

function Avatar({ src, alt, size = 22 }: { src?: string; alt: string; size?: number }) {
  const [img, setImg] = useState(src || '/images/avatar.svg');
  return (
    <Image
      src={img}
      alt={alt}
      width={size}
      height={size}
      className="rounded-full object-cover"
      unoptimized
      onError={() => setImg('/images/avatar.svg')}
    />
  );
}

type Props = {
  employees: PickerEmployee[];
  value?: string;
  onChange: (id: string) => void;
  placeholder?: string;
  buttonClassName?: string;
  emptyText?: string;
};

export default function KaryawanPicker({
  employees,
  value,
  onChange,
  placeholder = 'Pilih karyawan',
  buttonClassName = '',
  emptyText = 'Tidak ada data karyawan.',
}: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const current = useMemo(() => employees.find((e) => e.id === value), [employees, value]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return employees;
    return employees.filter((e) =>
      [e.name, e.division, e.department]
        .filter(Boolean)
        .some((x) => (x as string).toLowerCase().includes(s))
    );
  }, [employees, q]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={`w-full justify-between ${buttonClassName}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {current ? (
              <>
                <Avatar src={current.avatar} alt={current.name} />
                <span className="truncate">{current.name}</span>
              </>
            ) : (
              <span className="text-muted-foreground truncate">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[320px] p-3">
        <div className="mb-2 flex items-center gap-2">
          <Search className="h-4 w-4 shrink-0 opacity-60" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama/divisi/departemen…"
            aria-label="Cari karyawan"
          />
        </div>

        <div className="max-h-64 overflow-auto" role="listbox" aria-label="Daftar karyawan">
          {employees.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center text-sm">{emptyText}</div>
          ) : filtered.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center text-sm">Tidak ada hasil.</div>
          ) : (
            filtered.map((e) => (
              <button
                key={e.id}
                type="button"
                role="option"
                aria-selected={value === e.id}
                onClick={() => {
                  onChange(e.id);
                  setOpen(false);
                  setQ('');
                }}
                className={`hover:bg-muted/70 focus:bg-muted/70 flex w-full items-center gap-3 rounded-md px-2 py-2 text-left ${
                  value === e.id ? 'bg-muted/60' : ''
                }`}
              >
                <Avatar src={e.avatar} alt={e.name} size={24} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{e.name}</div>
                  {(e.division || e.department) && (
                    <div className="text-muted-foreground truncate text-xs">
                      {e.division || '-'} · {e.department || '-'}
                    </div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
