'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BANK_LIST } from '@/types/contract';
import {
  User,
  Building2,
  MapPin,
  Layers,
  Briefcase,
  Calendar,
  ArrowLeft,
  Check,
  CreditCard,
  Banknote,
  Clock,
  FileText,
  Loader2,
} from 'lucide-react';

import {
  useGetAllCompany,
  useGetAllOffice,
  useGetAllDepartments,
  useGetAllPosition,
} from '@/api/company';

import {
  useGetAllEmployeeByContractFlow,
  createContract,
  useLastContract,
  useGetAllComponentSallary,
} from '@/api/contract';

import { useGetAllWorkScheduleNonParam } from '@/api/company';
import type { CreateContract, CreateContractComponent } from '@/types/contract';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { formatIDR, parseIDR } from '@/components/ui/FormatIDR';
import { ComboboxField } from '@/components/ui/comobox-field';

interface InputFieldProps extends React.ComponentProps<typeof Input> {
  label: string;
  icon: React.ReactNode;
}

interface SelectFieldProps {
  label: string;
  icon?: React.ReactNode;
  value?: string;
  onChange: (v: string) => void;
  options: any[];
  disabled?: boolean;
  renderItem?: (o: any) => React.ReactNode;
}

type CreateContractForm = CreateContract & {
  components: CreateContractComponent[];
};

type ContractFlow = 'existing' | 'permanent' | null;

/* ============================= */
/* HELPERS */
/* ============================= */

function stripEmptyFields<T extends Record<string, any>>(obj: T) {
  const out: any = { ...obj };

  Object.keys(out).forEach((k) => {
    const v = out[k];

    // remove empty string
    if (typeof v === 'string' && v.trim() === '') delete out[k];
    // remove undefined
    if (v === undefined) delete out[k];
  });

  return out as Partial<T>;
}

/* ============================= */
/* MAIN COMPONENT */
/* ============================= */

export default function PromotionAndContractForm() {
  const router = useRouter();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const [flow, setFlow] = useState<ContractFlow>(null);

  const { componentSallary, componentSallaryLoading } = useGetAllComponentSallary();

  const [form, setForm] = useState<CreateContractForm>({
    user_id: '',
    company_id: '',
    office_id: '',
    department_id: '',
    position_id: '',
    attendance_mode: 'FLEXIBLE',
    work_schedules_id: '',
    has_annual_leave: true,
    start_date: '',
    end_date: '',
    status: 'ACTIVE',
    bank_name: '',
    bank_account_no: '',
    components: [],
  });

  /* ============================= */
  /* FETCH DATA */
  /* ============================= */

  const { employees, employeesLoading } = useGetAllEmployeeByContractFlow();

  const { company } = useGetAllCompany();
  const { workSchedule, workScheduleLoading } = useGetAllWorkScheduleNonParam();
  const { office } = useGetAllOffice(form.company_id);
  const { departments } = useGetAllDepartments(form.office_id);
  const { position } = useGetAllPosition(form.department_id);

  const { lastContract, loading: lastLoading } = useLastContract(form.user_id);

  /* ============================= */
  /* AUTO RULE KARTAP */
  /* ============================= */

  // kartap: end_date di-clear, tapi yang penting: TIDAK DIKIRIM saat submit
  useEffect(() => {
    if (flow === 'permanent') {
      setForm((prev) => ({ ...prev, end_date: '' }));
    }
  }, [flow]);

  // optional: autopopulate bank dari lastContract biar payload konsisten sama UI
  useEffect(() => {
    if (!lastContract) return;

    setForm((p) => ({
      ...p,
      bank_name: p.bank_name || lastContract.bank_name || '',
      bank_account_no: p.bank_account_no || lastContract.bank_account_no || '',
    }));
  }, [lastContract]);

  /* ============================= */
  /* FORM HANDLER */
  /* ============================= */

  const handleChange = (field: Exclude<keyof CreateContractForm, 'components'>, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  /* ============================= */
  /* COMPONENTS HANDLER */
  /* ============================= */

  const handleSelectComponentType = (index: number, componentTypeId: string) => {
    const selected = componentSallary.find((c: any) => c.id === componentTypeId);

    setForm((prev) => {
      const updated = [...prev.components];

      updated[index] = {
        ...updated[index],
        component_type_id: componentTypeId,
        amount:
          selected?.default_amount !== undefined
            ? Number(selected.default_amount)
            : updated[index].amount,
        currency_code: selected?.currency_code ?? updated[index].currency_code,
        note: selected?.note ?? updated[index].note,
      };

      return { ...prev, components: updated };
    });
  };

  const updateComponents = (items: CreateContractComponent[]) => {
    setForm((prev) => ({ ...prev, components: items }));
  };

  const addComponent = () => {
    updateComponents([
      ...form.components,
      {
        component_type_id: '',
        amount: 0,
        currency_code: 'IDR',
        note: '',
      },
    ]);
  };

  const updateComponent = (index: number, field: keyof CreateContractComponent, value: any) => {
    const updated = [...form.components];
    updated[index] = { ...updated[index], [field]: value };
    updateComponents(updated);
  };

  const removeComponent = (index: number) => {
    updateComponents(form.components.filter((_, i) => i !== index));
  };

  /* ============================= */
  /* SUBMIT */
  /* ============================= */

  const handleAddSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault?.();

    if (
      !form.user_id ||
      !form.company_id ||
      !form.office_id ||
      !form.department_id ||
      !form.position_id ||
      !form.start_date
    ) {
      return alert.error('Pastikan semua field wajib sudah diisi!');
    }

    // existing: end_date wajib
    if (flow !== 'permanent' && !form.end_date) {
      return alert.error('End Date wajib diisi untuk kontrak non-kartap.');
    }

    alert.confirm('Yakin ingin membuat kontrak baru ini?', async () => {
      setLoading(true);
      try {
        const { end_date, ...rest } = form;

        const rawPayload: any =
          flow === 'permanent'
            ? { ...rest } // no end_date at all
            : { ...rest, end_date }; // include end_date for PKWT

        const payload = stripEmptyFields(rawPayload);

        const res = await createContract(payload as any);

        if (!res || (res as any).success === false) {
          throw new Error((res as any)?.message || 'Gagal membuat kontrak.');
        }

        alert.success('Kontrak berhasil dibuat!');
        router.back();
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan.');
      } finally {
        setLoading(false);
      }
    });
  };

  const isValid = !!(form.user_id && form.start_date && (flow === 'permanent' || form.end_date));

  /* ============================= */
  /* UI */
  /* ============================= */

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">
      {/* HEADER */}
      <div className="mx-auto mb-6 max-w-6xl">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft size={18} /> Kembali
        </Button>
      </div>

      {/* CARD */}
      <div className="mx-auto max-w-6xl rounded-2xl bg-white p-10 shadow-lg">
        <h2 className="mb-8 flex items-center justify-center gap-2 text-center text-2xl font-bold">
          <FileText size={24} className="text-blue-600" />
          Kontrak Lanjutan
        </h2>

        {!flow && (
          <div className="mb-10 flex justify-center gap-6">
            <Button
              className="bg-warning h-20 w-52 rounded-2xl text-lg hover:bg-gray-700"
              onClick={() => setFlow('existing')}
            >
              Existing Employee
            </Button>

            <Button
              className="bg-success h-20 w-52 rounded-2xl text-lg"
              onClick={() => setFlow('permanent')}
            >
              Kartap / Permanent
            </Button>
          </div>
        )}

        {flow && (
          <div className="mb-10 flex justify-center gap-4">
            <Button className="h-20 w-52 rounded-2xl text-lg" disabled>
              {flow === 'existing' ? 'Existing' : 'Kartap'}
            </Button>

            <Button
              variant="ghost"
              onClick={() => {
                setFlow(null);
                setForm((p) => ({
                  ...p,
                  user_id: '',
                  company_id: '',
                  office_id: '',
                  department_id: '',
                  position_id: '',
                  start_date: '',
                  end_date: '',
                  bank_name: '',
                  bank_account_no: '',
                  components: [],
                }));
              }}
            >
              Ganti Mode
            </Button>
          </div>
        )}

        {/* PICK EMPLOYEE */}
        {flow && (
          <div className="mx-auto mb-10 max-w-md">
            <label className="mb-2 flex items-center gap-2 text-sm font-medium">
              <User size={16} /> Employee
            </label>

            <ComboboxField
              items={employees ?? []}
              value={form.user_id}
              disabled={employeesLoading}
              placeholder={employeesLoading ? 'Loading employee...' : 'Pilih Employee'}
              searchPlaceholder="Cari nama / posisi..."
              getValue={(u: any) => u.id}
              getLabel={(u: any) =>
                `${u.first_name} ${u.last_name ?? ''}${u.position?.name ? ` • ${u.position.name}` : ''}`
              }
              onChange={(val) => handleChange('user_id', val)}
            />
          </div>
        )}

        {/* LAST CONTRACT → FORM BARU */}
        {form.user_id && (
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[1fr_auto_1fr]">
            {/* LAST CONTRACT */}
            <div className="mb-6 rounded-xl border bg-gray-50 p-6">
              <h3 className="mb-4 font-semibold">Last Contract</h3>

              {!lastLoading && !lastContract && (
                <p className="text-sm text-gray-500">Belum ada kontrak sebelumnya</p>
              )}

              {lastContract && (
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  <Detail label="Company" value={lastContract.company?.name} />
                  <Detail label="Office" value={lastContract.office?.name} />
                  <Detail label="Department" value={lastContract.department?.name} />
                  <Detail label="Position" value={lastContract.position?.name} />
                  <Detail
                    label="End Date"
                    value={
                      lastContract.end_date
                        ? new Date(lastContract.end_date).toLocaleDateString()
                        : 'KARTAP'
                    }
                  />
                </div>
              )}
            </div>

            {/* ARROW */}
            <div className="flex items-center justify-center text-3xl text-gray-400">→</div>

            {/* FORM BARU */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* COMPANY */}
              <SelectField
                icon={<Building2 size={16} />}
                label="Company"
                value={form.company_id}
                onChange={(v) => {
                  handleChange('company_id', v);
                  handleChange('office_id', '');
                  handleChange('department_id', '');
                  handleChange('position_id', '');
                }}
                options={company}
              />

              {/* OFFICE */}
              <SelectField
                icon={<MapPin size={16} />}
                label="Office"
                value={form.office_id}
                onChange={(v) => {
                  handleChange('office_id', v);
                  handleChange('department_id', '');
                  handleChange('position_id', '');
                }}
                options={office}
                disabled={!form.company_id}
              />

              {/* DEPARTMENT */}
              <SelectField
                icon={<Layers size={16} />}
                label="Department"
                value={form.department_id}
                onChange={(v) => {
                  handleChange('department_id', v);
                  handleChange('position_id', '');
                }}
                options={departments}
                disabled={!form.office_id}
              />

              {/* POSITION */}
              <SelectField
                icon={<Briefcase size={16} />}
                label="Position"
                value={form.position_id}
                onChange={(v) => handleChange('position_id', v)}
                options={position}
                disabled={!form.department_id}
                renderItem={(o) => (
                  <>
                    {o.name}
                    {o.position_level?.name && ` • ${o.position_level.name}`}
                  </>
                )}
              />

              {/* START DATE */}
              <InputField
                icon={<Calendar size={16} />}
                label="Start Date"
                type="date"
                value={form.start_date}
                onChange={(e) => handleChange('start_date', (e.target as HTMLInputElement).value)}
              />

              {/* END DATE */}
              <InputField
                icon={<Calendar size={16} />}
                label="End Date"
                type="date"
                disabled={flow === 'permanent'}
                value={form.end_date || ''}
                onChange={(e) => handleChange('end_date', (e.target as HTMLInputElement).value)}
              />

              {/* ATTENDANCE MODE */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Clock size={16} /> Attendance Mode
                </label>
                <Select
                  value={form.attendance_mode}
                  onValueChange={(val) => handleChange('attendance_mode', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Mode Kehadiran" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FLEXIBLE">Flexible</SelectItem>
                    <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* JAM KERJA */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Clock size={16} /> Jam Kerja
                </label>
                <Select
                  value={(form.work_schedules_id as any) ?? 'NONE'}
                  onValueChange={(val) =>
                    handleChange('work_schedules_id', val === 'NONE' ? null : val)
                  }
                  disabled={workScheduleLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Jam Kerja" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="NONE">Tidak ada</SelectItem>

                    {workSchedule?.map((w: any) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* BANK NAME */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Banknote size={16} /> Bank Name
                </label>
                <Select
                  value={form.bank_name || ''}
                  onValueChange={(val) => handleChange('bank_name', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Bank" />
                  </SelectTrigger>
                  <SelectContent>
                    {BANK_LIST.map((b) => (
                      <SelectItem key={b.code} value={b.code}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* BANK ACCOUNT NO */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <CreditCard size={16} /> Bank Account No
                </label>
                <Input
                  type="text"
                  value={form.bank_account_no || ''}
                  onChange={(e) => handleChange('bank_account_no', e.target.value)}
                  placeholder="1234567890"
                />
              </div>

              {/* HAS ANNUAL LEAVE */}
              <div className="flex items-center gap-3">
                <Switch
                  checked={!!form.has_annual_leave}
                  onCheckedChange={(v) => handleChange('has_annual_leave', v)}
                />
                <span className="text-sm">Dapat Cuti Tahunan ?</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= COMPONENTS ================= */}
        <div className="mt-8 rounded-xl border bg-gray-50 p-4">
          <div className="mb-3 flex justify-between">
            <h3 className="font-semibold">Contract Components</h3>
            <Button size="small" variant="outline" onClick={addComponent}>
              + Add Component
            </Button>
          </div>

          {form.components.length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada component.</p>
          ) : (
            form.components.map((c, idx) => (
              <div
                key={idx}
                className="mb-2 grid grid-cols-12 gap-2 rounded-lg bg-white p-3 shadow-sm"
              >
                {/* COMPONENT TYPE */}
                <div className="col-span-4">
                  <label className="mb-1 block text-xs font-medium text-gray-600">
                    Component Type
                  </label>
                  <Select
                    value={c.component_type_id}
                    onValueChange={(val) => handleSelectComponentType(idx, val)}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={componentSallaryLoading ? 'Loading...' : 'Pilih Component'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {componentSallaryLoading ? (
                        <SelectItem value="loading" disabled>
                          Loading...
                        </SelectItem>
                      ) : componentSallary?.length === 0 ? (
                        <SelectItem value="empty" disabled>
                          Tidak ada component
                        </SelectItem>
                      ) : (
                        componentSallary.map((comp: any) => (
                          <SelectItem key={comp.id} value={comp.id}>
                            {comp.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* AMOUNT */}
                <div className="col-span-3">
                  <label className="mb-1 block text-xs font-medium text-gray-600">Amount</label>
                  <Input
                    inputMode="numeric"
                    value={formatIDR(c.amount)}
                    onChange={(e) => updateComponent(idx, 'amount', parseIDR(e.target.value))}
                    placeholder="Rp 0"
                  />
                </div>

                {/* CURRENCY */}
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
                  <Select
                    value={c.currency_code}
                    onValueChange={(v) => updateComponent(idx, 'currency_code', v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IDR">IDR</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* NOTE */}
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-gray-600">Note</label>
                  <Input
                    value={c.note || ''}
                    onChange={(e) => updateComponent(idx, 'note', e.target.value)}
                    placeholder="Optional"
                  />
                </div>

                {/* REMOVE */}
                <div className="col-span-1 flex items-end">
                  <Button size="small" className="bg-danger" onClick={() => removeComponent(idx)}>
                    ✕
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* VALIDATE BUTTON */}
        {isValid && (
          <Button className="mt-6 w-full" onClick={handleAddSubmit} disabled={loading}>
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                Creating...
              </div>
            ) : (
              <>
                <Check size={18} /> Validate
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

/* ============================= */
/* REUSABLE */
/* ============================= */

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <p>
      <span className="text-gray-500">{label}:</span>{' '}
      <span className="font-medium text-gray-800">{value || '—'}</span>
    </p>
  );
}

function SelectField({
  label,
  icon,
  value,
  onChange,
  options,
  disabled,
  renderItem,
}: SelectFieldProps) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-2 text-sm font-medium">
        {icon} {label}
      </label>

      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger>
          <SelectValue placeholder={`Pilih ${label}`} />
        </SelectTrigger>

        <SelectContent>
          {options?.map((o: any) => (
            <SelectItem key={o.id} value={o.id}>
              {renderItem ? renderItem(o) : o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function InputField({ label, icon, ...props }: InputFieldProps) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-2 text-sm font-medium">
        {icon} {label}
      </label>
      <Input {...props} />
    </div>
  );
}
