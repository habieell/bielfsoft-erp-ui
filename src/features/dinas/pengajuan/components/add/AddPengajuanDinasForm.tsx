// ui-hris/src/features/dinas/pengajuan/components/add/AddPengajuanDinasForm.tsx
'use client';

import type React from 'react';
import {
  memo,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';

import { useDebounce, useDebouncedEffect } from '@/hooks/useDebounce';
import { useGetMe } from '@/api/employee';
import type { IUser } from '@/types/employee';
import type { RequestType } from '@/types/request-type';

import type {
  AddPengajuanDinasFormValues,
  AdvanceItem,
  PengajuanDinasDraft,
  TripTypeCode,
  TransportCode,
} from '../../hooks/useAddPengajuanDinas';
import { sumAdvance } from '../../hooks/useAddPengajuanDinas';
import { formatIDR } from '@/components/ui/FormatIDR';
import { useBusinessTripTypes } from '../../hooks/useBusinessTripTypes';
import { useEmployeeSearch } from '../../hooks/useEmployeeSearch';
import { useResolvedManager } from '../../hooks/useResolvedManager';

/* ===================== Helpers ===================== */

function uid(): string {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function formatPrintedDate(date: Date): string {
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function fullName(u: any): string {
  return (
    u?.full_name ||
    [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
    u?.nickname ||
    u?.nip ||
    ''
  );
}

function fmtIDR(n: number): string {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

function joinNames(names: string[]) {
  const clean = (names || []).map((x) => String(x || '').trim()).filter(Boolean);
  return clean.join(', ');
}

function sameDivision(me: any, u: any) {
  const a = String(me?.department?.id || me?.department_id || '');
  const b = String(u?.department?.id || u?.department_id || '');
  if (!a || !b) return false;
  return a === b;
}

function isCompanyVehicle(transport?: TransportCode) {
  return String(transport || '').toUpperCase() === 'COMPANY_VEHICLE';
}

function idOf(u: any): string {
  return String(u?.id ?? '').trim();
}

function digitsOnly(s: string) {
  return String(s || '').replace(/[^\d]/g, '');
}

/* ===================== Small UI helpers (premium) ===================== */

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold text-black/50">{children}</div>;
}

function Hint({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-medium text-black/45">{children}</div>;
}

function Divider() {
  return <div className="h-px w-full bg-black/10" />;
}

/* ===================== Debounced Input (NO parent rerender per keystroke) ===================== */

type DebouncedInputProps = React.ComponentProps<typeof Input> & {
  value: string;
  delay?: number;
  onDebouncedChange: (next: string) => void;
};

const DebouncedInput = memo(function DebouncedInput({
  value,
  delay = 350,
  onDebouncedChange,
  onChange,
  onBlur,
  ...props
}: DebouncedInputProps) {
  const [inner, setInner] = useState<string>(String(value ?? ''));
  const lastPropRef = useRef<string>(String(value ?? ''));

  // Sync from parent ONLY when parent value actually changes externally
  useEffect(() => {
    const v = String(value ?? '');
    if (lastPropRef.current !== v) {
      lastPropRef.current = v;
      setInner(v);
    }
  }, [value]);

  // Keep a small debounce safety net if value changes programmatically
  useDebouncedEffect(
    () => {
      const currentProp = String(value ?? '');
      if (inner !== currentProp) {
        lastPropRef.current = inner;
        onDebouncedChange(inner);
      }
    },
    delay,
    inner
  );

  return (
    <Input
      {...props}
      value={inner}
      onChange={(e) => {
        const next = e.target.value;
        setInner(next);
        lastPropRef.current = next;
        onDebouncedChange(next);
        onChange?.(e);
      }}
      onBlur={(e) => {
        const next = e.target.value;
        if (next !== String(value ?? '')) {
          lastPropRef.current = next;
          onDebouncedChange(next);
        }
        onBlur?.(e);
      }}
    />
  );
});

/* ===================== Advance Items Editor (isolated state; no reset; smooth typing) ===================== */

type AdvanceUI = Record<string, { label: string; amountRaw: string }>;

export type AdvanceItemsEditorHandle = {
  getItems: () => AdvanceItem[];
  reset: () => void;
};

type AdvanceItemsEditorProps = {
  items: AdvanceItem[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onCommit: (next: AdvanceItem[]) => void; // debounced commit to parent
};

const AdvanceItemsEditor = memo(
  forwardRef<AdvanceItemsEditorHandle, AdvanceItemsEditorProps>(function AdvanceItemsEditor(
    { items, onAdd, onRemove, onCommit },
    ref
  ) {
    const [ui, setUI] = useState<AdvanceUI>({});

    const idsKey = useMemo(
      () => (items || []).map((x) => String((x as any).id)).join('|'),
      [items]
    );

    // Keep UI map in sync with current item IDs (no overwriting typed values)
    useEffect(() => {
      setUI((prev) => {
        const next: AdvanceUI = { ...prev };
        let changed = false;

        const ids = new Set((items || []).map((x) => String((x as any).id)));

        // add missing
        (items || []).forEach((it) => {
          const id = String((it as any).id);
          if (!next[id]) {
            next[id] = {
              label: String((it as any).label ?? ''),
              amountRaw: String((it as any).amount ?? 0),
            };
            changed = true;
          }
        });

        // remove stale
        Object.keys(next).forEach((id) => {
          if (!ids.has(id)) {
            delete next[id];
            changed = true;
          }
        });

        return changed ? next : prev;
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [idsKey]);

    const setLabel = useCallback((id: string, label: string) => {
      setUI((prev) => {
        const cur = prev[id] || { label: '', amountRaw: '0' };
        if (cur.label === label) return prev;
        return { ...prev, [id]: { ...cur, label } };
      });
    }, []);

    const setAmountRaw = useCallback((id: string, amountRaw: string) => {
      const raw = digitsOnly(amountRaw);
      setUI((prev) => {
        const cur = prev[id] || { label: '', amountRaw: '0' };
        if (cur.amountRaw === raw) return prev;
        return { ...prev, [id]: { ...cur, amountRaw: raw } };
      });
    }, []);

    const buildItemsWithUI = useCallback((): AdvanceItem[] => {
      return (items || []).map((it) => {
        const id = String((it as any).id);
        const u = ui[id];
        const label = u?.label ?? String((it as any).label ?? '');
        const amount = Number(u?.amountRaw ?? (it as any).amount ?? 0) || 0;
        return { ...(it as any), id, label, amount } as AdvanceItem;
      });
    }, [items, ui]);

    const uiGrandTotal = useMemo(() => {
      const built = buildItemsWithUI();
      return sumAdvance(built || []);
    }, [buildItemsWithUI]);

    // Debounced commit to parent (so parent & preview not rerender tiap ketik)
    useDebouncedEffect(
      () => {
        onCommit(buildItemsWithUI());
      },
      350,
      ui
    );

    useImperativeHandle(
      ref,
      () => ({
        getItems: () => buildItemsWithUI(),
        reset: () => setUI({}),
      }),
      [buildItemsWithUI]
    );

    return (
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-black">Estimasi Biaya</div>
            <div className="text-xs font-medium text-black/45">Grand Total = sum(amount).</div>
          </div>

          <Button
            type="button"
            variant="outline-general"
            size="small"
            className="rounded-2xl"
            onClick={onAdd}
          >
            + Tambah Item
          </Button>
        </div>

        {/* MOBILE */}
        <div className="mt-3 space-y-3 md:hidden">
          {(items || []).length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm font-medium text-black/55">
              Belum ada item. Klik <b className="text-black">Tambah Item</b>.
            </div>
          ) : (
            (items || []).map((it, idx) => {
              const id = String((it as any).id);
              const label = ui[id]?.label ?? String((it as any).label ?? '');
              const amountRaw = ui[id]?.amountRaw ?? String((it as any).amount ?? 0);
              return (
                <div key={id} className="rounded-2xl border border-black/10 bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-black/45">Item #{idx + 1}</div>
                      <div className="mt-0.5 text-sm font-semibold text-black">
                        {label.trim() ? label : '—'}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline-general"
                      size="small"
                      className="rounded-2xl"
                      onClick={() => onRemove(id)}
                    >
                      Hapus
                    </Button>
                  </div>

                  <div className="mt-3 grid gap-2">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-black/45">Label</div>
                      <Input
                        value={label}
                        onChange={(e) => setLabel(id, e.target.value)}
                        placeholder="Contoh: Parkir & tol"
                        className="h-11 rounded-2xl border-black/10"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-black/45">Amount</div>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={formatIDR(Number(amountRaw || 0))}
                        onChange={(e) => setAmountRaw(id, e.target.value)}
                        placeholder="Rp 0"
                        className="h-11 rounded-2xl border-black/10 text-right"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-black">Grand Total</span>
              <span className="font-semibold text-black">{fmtIDR(uiGrandTotal)}</span>
            </div>
          </div>
        </div>

        {/* DESKTOP */}
        <div className="mt-3 hidden md:block">
          <div className="overflow-x-auto rounded-2xl border border-black/10">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.02]">
                <tr className="text-left">
                  <th className="px-3 py-2 text-xs font-semibold text-black/55">Label</th>
                  <th className="px-3 py-2 text-right text-xs font-semibold text-black/55">
                    Amount
                  </th>
                  <th className="w-[120px] px-3 py-2"></th>
                </tr>
              </thead>

              <tbody>
                {(items || []).length === 0 ? (
                  <tr>
                    <td className="px-3 py-4 text-sm font-medium text-black/45" colSpan={3}>
                      Belum ada item. Klik <b className="text-black">Tambah Item</b>.
                    </td>
                  </tr>
                ) : (
                  (items || []).map((it) => {
                    const id = String((it as any).id);
                    const label = ui[id]?.label ?? String((it as any).label ?? '');
                    const amountRaw = ui[id]?.amountRaw ?? String((it as any).amount ?? 0);
                    return (
                      <tr key={id} className="border-t border-black/10">
                        <td className="px-3 py-2">
                          <Input
                            value={label}
                            onChange={(e) => setLabel(id, e.target.value)}
                            placeholder="Contoh: Parkir & tol"
                            className="h-11 rounded-2xl border-black/10"
                          />
                        </td>

                        <td className="px-3 py-2 text-right">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={formatIDR(Number(amountRaw || 0))}
                            onChange={(e) => setAmountRaw(id, e.target.value)}
                            placeholder="Rp 0"
                            className="h-11 rounded-2xl border-black/10 text-right"
                          />
                        </td>

                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="outline-general"
                            size="small"
                            className="rounded-2xl"
                            onClick={() => onRemove(id)}
                          >
                            Hapus
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm">
            <span className="font-semibold text-black">Grand Total</span>
            <span className="font-semibold text-black">{fmtIDR(uiGrandTotal)}</span>
          </div>
        </div>
      </Card>
    );
  })
);

/* ===================== Props ===================== */

type Props = {
  submitting: boolean;
  error: string | null;
  message: string | null;
  onSubmit: (values: AddPengajuanDinasFormValues) => void | Promise<void>;
  onPreviewChange: (draft: PengajuanDinasDraft | null) => void;
};

export default function AddPengajuanDinasForm({
  submitting,
  error,
  message,
  onSubmit,
  onPreviewChange,
}: Props) {
  /* ===================== Base data ===================== */

  const { me } = useGetMe(true);
  const alert = useAlert();
  const { tripTypes, tripTypesLoading } = useBusinessTripTypes(true);

  const requestTypes = useMemo(() => {
    const list = (tripTypes ?? []) as any[];
    return list.filter((x) => {
      const s = String(x?.status || '').toUpperCase();
      return !s || s === 'ACTIVE';
    }) as RequestType[];
  }, [tripTypes]);

  const { atasanUser, atasanDivision, atasanPosition, atasanBusinessUnit } =
    useResolvedManager(true);

  /* ===================== Form state ===================== */

  const [values, setValues] = useState<AddPengajuanDinasFormValues>({
    typeId: undefined,
    typeCode: undefined,

    picUserId: undefined,
    memberUserIds: [],

    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',

    destination: '',
    note: '',

    distanceKm: 0,
    transport: 'OTHER',
    tripNote: '',

    needsVehicle: false,

    needsCashAdvance: false,
    advanceItems: [],
    attachments: [],
  });

  const setField = useCallback(
    <K extends keyof AddPengajuanDinasFormValues>(k: K, v: AddPengajuanDinasFormValues[K]) => {
      setValues((prev) => {
        if ((prev as any)[k] === v) return prev;
        return { ...prev, [k]: v };
      });
    },
    []
  );

  const setTransport = useCallback((transport: TransportCode) => {
    setValues((prev) => {
      const nextNeedsVehicle = isCompanyVehicle(transport);
      if (prev.transport === transport && prev.needsVehicle === nextNeedsVehicle) return prev;
      return { ...prev, transport, needsVehicle: nextNeedsVehicle };
    });
  }, []);

  const [sameDivisionOnly, setSameDivisionOnly] = useState(true);

  /* ===================== PIC search ===================== */

  const [picOpen, setPicOpen] = useState(false);
  const [picQuery, setPicQuery] = useState('');
  const picDebounced = useDebounce(picQuery, 350);

  const { users: picRaw, loading: picLoading } = useEmployeeSearch(picDebounced, picOpen, {
    minChars: 1,
    perPage: 10,
  });

  const [picSelected, setPicSelected] = useState<IUser | null>(null);

  useEffect(() => {
    if (!values.picUserId) {
      if (picSelected) setPicSelected(null);
      return;
    }
  }, [values.picUserId, picSelected]);

  /* ===================== Members ===================== */

  const [members, setMembers] = useState<IUser[]>([]);

  useEffect(() => {
    const ids = members.map((m) => idOf(m)).filter(Boolean);
    setValues((prev) => {
      const prevIds = (prev.memberUserIds || []).map(String);
      const same =
        prevIds.length === ids.length && prevIds.every((x, i) => String(x) === String(ids[i]));
      if (same) return prev;
      return { ...prev, memberUserIds: ids };
    });
  }, [members]);

  const usedUserIds = useMemo(() => {
    const s = new Set<string>();
    if (values.picUserId) s.add(String(values.picUserId));
    members.forEach((m) => {
      const id = idOf(m);
      if (id) s.add(id);
    });
    return s;
  }, [values.picUserId, members]);

  const [memberOpen, setMemberOpen] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const memberDebounced = useDebounce(memberQuery, 350);

  const { users: memberRaw, loading: memberLoading } = useEmployeeSearch(
    memberDebounced,
    memberOpen,
    { minChars: 1, perPage: 10 }
  );

  const picCandidates = useMemo(() => {
    const list = (picRaw || []).filter((u) => idOf(u));
    const filtered = sameDivisionOnly && me ? list.filter((u) => sameDivision(me, u)) : list;
    return filtered.filter((u) => !usedUserIds.has(idOf(u)));
  }, [picRaw, sameDivisionOnly, me, usedUserIds]);

  const memberCandidates = useMemo(() => {
    const list = (memberRaw || []).filter((u) => idOf(u));
    const filtered = sameDivisionOnly && me ? list.filter((u) => sameDivision(me, u)) : list;
    return filtered.filter((u) => !usedUserIds.has(idOf(u)));
  }, [memberRaw, sameDivisionOnly, me, usedUserIds]);

  const pickPic = useCallback(
    (u: IUser) => {
      const id = idOf(u);
      if (!id) return;
      if (usedUserIds.has(id)) return;

      setValues((prev) => ({ ...prev, picUserId: id }));
      setPicSelected(u);

      setPicQuery('');
      setPicOpen(false);
    },
    [usedUserIds]
  );

  const clearPic = useCallback(() => {
    setValues((prev) => ({ ...prev, picUserId: undefined }));
    setPicSelected(null);
    setPicQuery('');
  }, []);

  const addMember = useCallback(
    (u: IUser) => {
      const id = idOf(u);
      if (!id) return;
      if (usedUserIds.has(id)) return;

      setMembers((prev) => [...prev, u]);

      setMemberQuery('');
      setMemberOpen(false);
    },
    [usedUserIds]
  );

  const removeMember = useCallback((userId: string) => {
    setMembers((prev) => prev.filter((m) => idOf(m) !== String(userId)));
  }, []);

  /* ===================== Derivations ===================== */

  const selectedRequestType = useMemo(() => {
    if (!values.typeId) return null;
    return requestTypes.find((x: any) => String(x.id) === String(values.typeId)) || null;
  }, [requestTypes, values.typeId]);

  const pengajuProfile = useMemo(() => {
    if (!me) return null;
    return {
      name: fullName(me),
      division: me.department?.name || '',
      position: me.position?.name || '',
      businessUnit: me.company?.name || '',
    };
  }, [me]);

  const grandTotal = useMemo(() => sumAdvance(values.advanceItems || []), [values.advanceItems]);

  /* ===================== Preview Draft Sync (debounced; avoid rerender storm) ===================== */

  const lastDraftKeyRef = useRef<string>('');

  const draft = useMemo<PengajuanDinasDraft | null>(() => {
    if (!pengajuProfile) return null;

    const printedDate = formatPrintedDate(new Date());

    const picName = values.picUserId ? fullName(picSelected || {}) : '';
    const memberNames = members.map((m) => fullName(m)).filter(Boolean);
    const assigneeNamesArr = [picName, ...memberNames].filter(Boolean);

    const needsCashAdvance = !!values.needsCashAdvance;

    return {
      tripId: undefined,
      printedDate,

      typeName: selectedRequestType?.name,
      typeCode: (selectedRequestType?.code as TripTypeCode) || values.typeCode,

      pengajuName: pengajuProfile.name,
      pengajuDivision: pengajuProfile.division,
      pengajuPosition: pengajuProfile.position,
      pengajuBusinessUnit: pengajuProfile.businessUnit,

      atasanName: atasanUser ? fullName(atasanUser) : undefined,
      atasanDivision: atasanDivision || undefined,
      atasanPosition: atasanPosition || undefined,
      atasanBusinessUnit: atasanBusinessUnit || undefined,

      picUserId: values.picUserId,
      picName: picName || '',
      picDivision: (picSelected as any)?.department?.name || '',
      picPosition: (picSelected as any)?.position?.name || '',
      picBusinessUnit: (picSelected as any)?.company?.name || '',

      memberNames: assigneeNamesArr,
      assigneeNames: joinNames(assigneeNamesArr),

      startDate: values.startDate,
      endDate: values.endDate,
      startTime: values.startTime || undefined,
      endTime: values.endTime || undefined,
      destination: values.destination,
      note: values.note,

      tripNote: values.tripNote || '',
      distanceKm: values.distanceKm || 0,
      transport: values.transport || 'OTHER',

      needsVehicle: !!isCompanyVehicle(values.transport),
      needsCashAdvance,

      advanceItems: needsCashAdvance ? (values.advanceItems ?? []) : [],
      grandTotal: needsCashAdvance ? grandTotal : 0,
    };
  }, [
    pengajuProfile,
    values,
    selectedRequestType,
    members,
    picSelected,
    grandTotal,
    atasanUser,
    atasanDivision,
    atasanPosition,
    atasanBusinessUnit,
  ]);

  const draftKey = useMemo(() => {
    if (!draft) return '__NULL__';
    // stringify only when draft (debounced updates) changes
    return JSON.stringify(draft);
  }, [draft]);

  useDebouncedEffect(
    () => {
      if (!draft) {
        const key = '__NULL__';
        if (lastDraftKeyRef.current !== key) {
          lastDraftKeyRef.current = key;
          onPreviewChange(null);
        }
        return;
      }

      if (lastDraftKeyRef.current === draftKey) return;
      lastDraftKeyRef.current = draftKey;
      onPreviewChange(draft);
    },
    250,
    draftKey
  );

  /* ===================== Advance Items (structure in parent; typing isolated in editor) ===================== */

  const addAdvanceItem = useCallback(() => {
    setValues((prev) => ({
      ...prev,
      advanceItems: [...(prev.advanceItems || []), { id: uid(), label: '', amount: 0 }],
    }));
  }, []);

  const removeAdvanceItem = useCallback((id: string) => {
    setValues((prev) => ({
      ...prev,
      advanceItems: (prev.advanceItems || []).filter((it) => String((it as any).id) !== String(id)),
    }));
  }, []);

  const advanceEditorRef = useRef<AdvanceItemsEditorHandle | null>(null);

  const commitAdvanceItems = useCallback((next: AdvanceItem[]) => {
    setValues((prev) => {
      // avoid pointless rerenders
      const prevStr = JSON.stringify(prev.advanceItems || []);
      const nextStr = JSON.stringify(next || []);
      if (prevStr === nextStr) return prev;
      return { ...prev, advanceItems: next };
    });
  }, []);

  /* ===================== Attachments (FIX MULTIPLE) ===================== */

  const handlePickFiles = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setValues((prev) => ({
      ...prev,
      attachments: [...(prev.attachments || []), ...files],
    }));

    e.currentTarget.value = '';
  }, []);

  const removeAttachment = useCallback((index: number) => {
    setValues((prev) => ({
      ...prev,
      attachments: (prev.attachments || []).filter((_, i) => i !== index),
    }));
  }, []);

  const clearAttachments = useCallback(() => {
    setValues((prev) => ({ ...prev, attachments: [] }));
  }, []);

  /* ===================== Submit (flush latest advance UI) ===================== */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const transport = (values.transport || 'OTHER') as TransportCode;

    // IMPORTANT: make sure latest typed advance values are included even if debounce not committed yet
    const latestAdvanceItems =
      values.needsCashAdvance && advanceEditorRef.current
        ? advanceEditorRef.current.getItems()
        : values.advanceItems;

    await onSubmit({
      ...values,
      transport,
      needsVehicle: isCompanyVehicle(transport),
      advanceItems: values.needsCashAdvance ? latestAdvanceItems || [] : [],
    } as any);
  };

  /* ===================== Render ===================== */

  const picText = useMemo(() => {
    if (picSelected) {
      return `${fullName(picSelected)}${(picSelected as any)?.nip ? ` (${(picSelected as any).nip})` : ''}`;
    }
    if (values.picUserId) return `PIC dipilih (${values.picUserId})`;
    return 'Cari & pilih PIC...';
  }, [picSelected, values.picUserId]);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="border-danger/30 bg-danger/5 text-danger rounded-2xl border px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}
      {message && (
        <div className="border-success/30 bg-success/5 text-success rounded-2xl border px-4 py-3 text-sm font-medium">
          {message}
        </div>
      )}

      {/* SECTION: Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold text-black">Form Pengajuan Dinas</div>
          <div className="text-xs font-medium text-black/45">
            Isi data inti dulu, lanjut PIC & member, lalu biaya & lampiran.
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" size="small">
            {values.typeId ? 'Type selected' : 'Type required'}
          </Badge>
          <Badge variant="outline" size="small">
            {values.picUserId ? 'PIC selected' : 'PIC required'}
          </Badge>
        </div>
      </div>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        {/* Jenis dinas + Periode */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <FieldLabel>Jenis Dinas</FieldLabel>

            <Select
              value={values.typeId ? String(values.typeId) : ''}
              onValueChange={(val) => {
                const rt = requestTypes.find((x: any) => String(x.id) === String(val));
                setValues((prev) => ({
                  ...prev,
                  typeId: val || undefined,
                  typeCode: (rt?.code as TripTypeCode) || undefined,
                }));
              }}
            >
              <SelectTrigger className="h-11 rounded-2xl border-black/10">
                <SelectValue placeholder={tripTypesLoading ? 'Memuat...' : 'Pilih jenis dinas'} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {requestTypes.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-black/45">
                    Tidak ada request type BUSINESS_TRIP.
                  </div>
                ) : (
                  requestTypes.map((x: any) => (
                    <SelectItem key={String(x.id)} value={String(x.id)}>
                      {x.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <FieldLabel>Mulai</FieldLabel>

              <Input
                type="date"
                value={values.startDate ?? ''}
                max={values.endDate ?? undefined}
                onChange={(e) => {
                  const value = e.target.value;

                  setField('startDate', value);
                  if (values.endDate && new Date(value) > new Date(values.endDate)) {
                    setField('endDate', '');
                  }
                }}
                className="h-11 rounded-2xl border-black/10"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel>Selesai</FieldLabel>

              <Input
                type="date"
                value={values.endDate ?? ''}
                min={values.startDate ?? undefined}
                onChange={(e) => setField('endDate', e.target.value || '')}
                className="h-11 rounded-2xl border-black/10"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel>Jam Mulai (opsional)</FieldLabel>

              <Input
                type="time"
                value={values.startTime ?? ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setField('startTime', value);

                  if (values.endTime && value === values.endTime) {
                    setField('endTime', '');
                  }
                }}
                className="h-11 rounded-2xl border-black/10"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel>Jam Selesai (opsional)</FieldLabel>

              <Input
                type="time"
                value={values.endTime ?? ''}
                onChange={(e) => {
                  const value = e.target.value;

                  if (values.startTime && value === values.startTime) {
                    alert.error('Jam selesai tidak boleh sama dengan jam mulai');
                    return;
                  }

                  setField('endTime', value);
                }}
                className="h-11 rounded-2xl border-black/10"
              />
            </div>
          </div>
        </div>

        <Divider />

        {/* Toggle divisi */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-black">Filter kandidat user</div>
            <Hint>Kalau mau ambil lintas divisi, matiin toggle ini.</Hint>
          </div>

          <div className="flex items-center gap-2">
            <Switch checked={sameDivisionOnly} onCheckedChange={setSameDivisionOnly} />
            <span className="text-sm font-semibold text-black">
              {sameDivisionOnly ? 'Divisi saya' : 'Semua divisi'}
            </span>
          </div>
        </div>
      </Card>

      {/* PIC */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-black">Menugaskan kepada (PIC)</div>
            <Hint>Pilih PIC dulu, lalu tambahkan anggota/member.</Hint>
          </div>

          {values.picUserId ? (
            <Button type="button" variant="outline-general" size="small" onClick={clearPic}>
              Reset PIC
            </Button>
          ) : null}
        </div>

        <div className="mt-3 space-y-2">
          <FieldLabel>PIC (User)</FieldLabel>

          <Popover open={picOpen} onOpenChange={setPicOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline-general"
                className="h-11 w-full justify-between rounded-2xl"
              >
                <span className="truncate text-left">{picText}</span>
                <span className="text-black/40">▼</span>
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[520px] max-w-[calc(100vw-24px)] p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Cari nama / NIP / UUID..."
                  value={picQuery}
                  onValueChange={(v) => setPicQuery(v)}
                />

                <CommandList>
                  <CommandEmpty>
                    {picLoading
                      ? 'Mencari...'
                      : picDebounced?.trim()
                        ? 'Tidak ada kandidat.'
                        : 'Ketik untuk mulai search.'}
                  </CommandEmpty>

                  <CommandGroup heading="Hasil">
                    {picCandidates.map((u) => (
                      <CommandItem key={idOf(u)} value={idOf(u)} onSelect={() => pickPic(u)}>
                        <div className="flex w-full flex-col gap-0.5">
                          <div className="text-sm font-semibold text-black">
                            {fullName(u)} {(u as any)?.nip ? `(${(u as any).nip})` : ''}
                          </div>
                          <div className="text-xs font-medium text-black/45">
                            {(u as any)?.department?.name || '-'} •{' '}
                            {(u as any)?.position?.name || '-'}
                            {' • '}
                            {(u as any)?.company?.name || '-'}
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <FieldLabel>Divisi</FieldLabel>
            <Input
              readOnly
              value={(picSelected as any)?.department?.name || ''}
              className="h-11 rounded-2xl border-black/10"
            />
          </div>
          <div className="space-y-2">
            <FieldLabel>Jabatan</FieldLabel>
            <Input
              readOnly
              value={(picSelected as any)?.position?.name || ''}
              className="h-11 rounded-2xl border-black/10"
            />
          </div>
          <div className="space-y-2">
            <FieldLabel>Business Unit</FieldLabel>
            <Input
              readOnly
              value={(picSelected as any)?.company?.name || ''}
              className="h-11 rounded-2xl border-black/10"
            />
          </div>
        </div>
      </Card>

      {/* Member */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-black">Anggota Dinas (Member)</div>
            <Hint>Bisa tambah beberapa orang. Tidak boleh duplikat dengan PIC.</Hint>
          </div>

          <Popover open={memberOpen} onOpenChange={setMemberOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline-general" size="small" className="rounded-2xl">
                + Tambah Member
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[520px] max-w-[calc(100vw-24px)] p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Cari nama / NIP / UUID..."
                  value={memberQuery}
                  onValueChange={(v) => setMemberQuery(v)}
                />

                <CommandList>
                  <CommandEmpty>
                    {memberLoading
                      ? 'Mencari...'
                      : memberDebounced?.trim()
                        ? 'Tidak ada kandidat.'
                        : 'Ketik untuk mulai search.'}
                  </CommandEmpty>

                  <CommandGroup heading="Hasil">
                    {memberCandidates.map((u) => (
                      <CommandItem key={idOf(u)} value={idOf(u)} onSelect={() => addMember(u)}>
                        <div className="flex w-full flex-col gap-0.5">
                          <div className="text-sm font-semibold text-black">
                            {fullName(u)} {(u as any)?.nip ? `(${(u as any).nip})` : ''}
                          </div>
                          <div className="text-xs font-medium text-black/45">
                            {(u as any)?.department?.name || '-'} •{' '}
                            {(u as any)?.position?.name || '-'}
                            {' • '}
                            {(u as any)?.company?.name || '-'}
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="mt-3 space-y-2">
          {members.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm font-medium text-black/55">
              Belum ada member.
            </div>
          ) : (
            members.map((m) => (
              <div
                key={idOf(m)}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-black">{fullName(m)}</div>
                  <div className="mt-0.5 text-xs font-medium text-black/45">
                    {(m as any)?.department?.name || '-'} • {(m as any)?.position?.name || '-'}
                    {' • '}
                    {(m as any)?.company?.name || '-'}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline-general"
                  size="small"
                  className="rounded-2xl"
                  onClick={() => removeMember(idOf(m))}
                >
                  Hapus
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Detail tugas */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div>
          <div className="text-sm font-semibold text-black">Detail tugas / perjalanan dinas</div>
          <Hint>Tujuan, agenda, transport, jarak, dan catatan perjalanan.</Hint>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <FieldLabel>Tujuan (Kota/Lokasi)</FieldLabel>
            <DebouncedInput
              value={values.destination || ''}
              onDebouncedChange={(v) => setField('destination', v)}
              delay={400}
              placeholder="Contoh: Kantor Klien / Bandung"
              className="h-11 rounded-2xl border-black/10"
            />
          </div>

          <div className="space-y-2">
            <FieldLabel>Agenda / Catatan</FieldLabel>
            <DebouncedInput
              value={values.note || ''}
              onDebouncedChange={(v) => setField('note', v)}
              delay={400}
              placeholder="Contoh: meeting client, survey lokasi, dll."
              className="h-11 rounded-2xl border-black/10"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <FieldLabel>Transport</FieldLabel>
            <Select
              value={String(values.transport || 'OTHER')}
              onValueChange={(v) => setTransport(v as any)}
            >
              <SelectTrigger className="h-11 rounded-2xl border-black/10">
                <SelectValue placeholder="Pilih transport" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="COMPANY_VEHICLE">Kendaraan Perusahaan</SelectItem>
                <SelectItem value="PRIVATE_VEHICLE">Kendaraan Pribadi</SelectItem>
                <SelectItem value="PUBLIC_TRANSPORT">Kendaraan Umum</SelectItem>
                <SelectItem value="OTHER">Lainnya</SelectItem>
              </SelectContent>
            </Select>

            <Hint>
              Kendaraan Perusahaan:{' '}
              <b className="text-black">{isCompanyVehicle(values.transport) ? 'Ya' : 'Tidak'}</b>{' '}
              (otomatis)
            </Hint>
          </div>

          <div className="space-y-2 sm:col-span-3">
            <FieldLabel>Catatan Perjalanan (Trip Note) (opsional)</FieldLabel>
            <DebouncedInput
              value={values.tripNote || ''}
              onDebouncedChange={(v) => setField('tripNote', v)}
              delay={400}
              placeholder="Contoh: Berangkat dari kantor jam 09.00, kembali estimasi jam 17.00."
              className="h-11 rounded-2xl border-black/10"
            />
          </div>
        </div>
      </Card>

      {/* Butuh Dana */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-black">Butuh Biaya (Cash Advance)</div>
            <Hint>Kalau tidak butuh biaya, lampiran estimasi biaya tidak muncul.</Hint>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              checked={!!values.needsCashAdvance}
              onCheckedChange={(v) => {
                setValues((prev) => ({
                  ...prev,
                  needsCashAdvance: v,
                  advanceItems: v ? prev.advanceItems : [],
                }));
                if (!v) advanceEditorRef.current?.reset();
              }}
            />
            <span className="text-sm font-semibold text-black">
              {values.needsCashAdvance ? 'Ya' : 'Tidak'}
            </span>
          </div>
        </div>
      </Card>

      {/* Estimasi Biaya */}
      {!!values.needsCashAdvance && (
        <AdvanceItemsEditor
          ref={advanceEditorRef}
          items={(values.advanceItems || []) as any}
          onAdd={addAdvanceItem}
          onRemove={removeAdvanceItem}
          onCommit={commitAdvanceItems}
        />
      )}

      {/* Attachments */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-black">Attachment (Optional)</div>
            <Hint>
              Akan dikirim sebagai multipart key: <b className="text-black">attachments</b> (repeat)
            </Hint>
          </div>

          {(values.attachments || []).length > 0 ? (
            <Button
              type="button"
              variant="outline-general"
              size="small"
              className="rounded-2xl"
              onClick={clearAttachments}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <div className="mt-3">
          <Input
            type="file"
            multiple
            onChange={handlePickFiles}
            className="h-11 rounded-2xl border-black/10"
          />
        </div>

        {(values.attachments || []).length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="text-xs font-medium text-black/45">
              Dipilih: <b className="text-black">{(values.attachments || []).length}</b> file
            </div>

            <div className="space-y-2">
              {(values.attachments || []).map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-black">{f.name}</div>
                    <div className="mt-0.5 text-xs font-medium text-black/45">
                      {(f.size / 1024).toFixed(0)} KB
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline-general"
                    size="small"
                    className="rounded-2xl"
                    onClick={() => removeAttachment(idx)}
                  >
                    Hapus
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Submit */}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          {!values.typeId && (
            <div className="text-xs font-medium text-black/45">* Jenis dinas wajib dipilih.</div>
          )}
          {!values.picUserId && (
            <div className="text-xs font-medium text-black/45">* PIC wajib dipilih.</div>
          )}
        </div>

        <Button
          type="submit"
          variant="black"
          className="h-11 rounded-2xl px-5"
          disabled={submitting || !values.typeId || !values.picUserId}
        >
          {submitting ? 'Menyimpan...' : 'Simpan Pengajuan'}
        </Button>
      </div>
    </form>
  );
}
