'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  User,
  Building2,
  MapPin,
  Layers,
  Briefcase,
  Clock,
  Calendar,
  Banknote,
  CreditCard,
  FileText,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import {
  useGetAllCompany,
  useGetAllOffice,
  useGetAllDepartments,
  useGetAllPosition,
} from '@/api/company';
import { useGetAllWorkScheduleNonParam } from '@/api/company';
import {
  useGetAllCandidateEmployee,
  createContract,
  useGetAllComponentSallary,
} from '@/api/contract';
import type { CreateContract, CreateContractComponent } from '@/types/contract';
import { BANK_LIST } from '@/types/contract';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { formatIDR, parseIDR } from '@/components/ui/FormatIDR';
import { ComboboxField } from '@/components/ui/comobox-field';

/* ================= LOCAL TYPE (FIX TS ERROR) ================= */
type CreateContractForm = CreateContract & {
  components: CreateContractComponent[];
};

export default function CreateContractRegular() {
  const [form, setForm] = useState<CreateContractForm>({
    user_id: '',
    company_id: '',
    office_id: '',
    department_id: '',
    position_id: '',
    attendance_mode: 'FLEXIBLE',
    work_schedules_id: null,
    has_annual_leave: true,
    start_date: '',
    end_date: '',
    status: 'ACTIVE',
    bank_name: '',
    bank_account_no: '',
    components: [],
  });

  const { candidateEmployee, candidateEmployeeLoading } = useGetAllCandidateEmployee();
  const { company, companyLoading } = useGetAllCompany();
  const { workSchedule, workScheduleLoading } = useGetAllWorkScheduleNonParam();
  const { office, officeLoading } = useGetAllOffice(form.company_id);
  const { departments, departmentLoading } = useGetAllDepartments(form.office_id);
  const { position, positionLoading } = useGetAllPosition(form.department_id);
  const { componentSallary, componentSallaryLoading } = useGetAllComponentSallary();

  const router = useRouter();
  const alert = useAlert();
  const [loading, setLoading] = useState(false);

  /* ================= FORM HANDLER ================= */
  const handleChange = (field: Exclude<keyof CreateContractForm, 'components'>, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isValidDate = (dateStr: string) => {
    if (!dateStr) return false;

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return false;

    const year = date.getFullYear();

    // batas wajar HRIS
    if (year < 2000 || year > 2100) return false;

    return true;
  };

  /* ================= COMPONENTS HANDLER ================= */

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

      return {
        ...prev,
        components: updated,
      };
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

  /* ================= SUBMIT ================= */
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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

    // VALIDASI FORMAT DATE
    if (!isValidDate(form.start_date)) {
      return alert.error('Tanggal Mulai tidak valid!');
    }

    if (form.end_date && !isValidDate(form.end_date)) {
      return alert.error('Tanggal Berakhir tidak valid!');
    }

    // VALIDASI LOGIKA TANGGAL
    const start = new Date(form.start_date);
    const end = form.end_date ? new Date(form.end_date) : null;

    if (end && start > end) {
      return alert.error('Tanggal Berakhir tidak boleh lebih awal dari Tanggal Mulai!');
    }

    alert.confirm('Yakin ingin membuat kontrak baru ini?', async () => {
      setLoading(true);
      try {
        const res = await createContract(form);

        if (!res || res.success === false) {
          throw new Error(res?.message || 'Gagal membuat kontrak.');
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

  return (
    <div className="flex min-h-screen flex-col items-center bg-gray-50 px-4 py-8">
      {/* HEADER / BACK BUTTON */}
      <div className="mb-4 flex w-full max-w-4xl items-center">
        <Button
          variant="ghost"
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          onClick={() => router.back()}
        >
          <ArrowLeft size={18} />
          Kembali
        </Button>
      </div>

      {/* MAIN CARD */}
      <div className="w-full max-w-4xl rounded-2xl bg-white p-8 shadow-lg">
        {/* HEADER */}
        <div className="mb-8 flex items-center justify-center gap-3">
          <FileText size={28} className="text-blue-600" />
          <h2 className="text-2xl font-semibold text-gray-800">Create New Contract</h2>
        </div>

        {/* FORM GRID */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* KIRI */}
          <div className="space-y-4">
            {/* USER */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <User size={16} /> User
              </label>
              <ComboboxField
                items={candidateEmployee ?? []}
                value={form.user_id}
                disabled={candidateEmployeeLoading}
                placeholder={candidateEmployeeLoading ? 'Loading...' : 'Pilih User'}
                searchPlaceholder="Cari nama user..."
                getValue={(u: any) => u.id}
                getLabel={(u: any) =>
                  `${u.nip} - ${u.first_name} ${u.last_name ?? ''} - ${u.contacts?.primary_mail ?? ''}`
                }
                onChange={(val) => handleChange('user_id', val)}
              />
            </div>

            {/* COMPANY */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <Building2 size={16} /> Company
              </label>
              <Select
                value={form.company_id}
                onValueChange={(val) => {
                  handleChange('company_id', val);
                  handleChange('office_id', '');
                  handleChange('department_id', '');
                  handleChange('position_id', '');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={companyLoading ? 'Loading...' : 'Pilih Company'} />
                </SelectTrigger>
                <SelectContent>
                  {companyLoading ? (
                    <SelectItem value="loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : company?.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      Tidak ada company
                    </SelectItem>
                  ) : (
                    company?.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* OFFICE */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <MapPin size={16} /> Office
              </label>
              <Select
                value={form.office_id}
                onValueChange={(val) => {
                  handleChange('office_id', val);
                  handleChange('department_id', '');
                  handleChange('position_id', '');
                }}
                disabled={!form.company_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder={officeLoading ? 'Loading...' : 'Pilih Office'} />
                </SelectTrigger>
                <SelectContent>
                  {officeLoading ? (
                    <SelectItem value="loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : office?.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      Tidak ada office
                    </SelectItem>
                  ) : (
                    office?.map((o: any) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* DEPARTMENT */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <Layers size={16} /> Department
              </label>
              <Select
                value={form.department_id}
                onValueChange={(val) => {
                  handleChange('department_id', val);
                  handleChange('position_id', '');
                }}
                disabled={!form.office_id}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={departmentLoading ? 'Loading...' : 'Pilih Department'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {departmentLoading ? (
                    <SelectItem value="loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : departments?.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      Tidak ada department
                    </SelectItem>
                  ) : (
                    departments?.map((dep: any) => (
                      <SelectItem key={dep.id} value={dep.id}>
                        {dep.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* BANK NAME */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <Banknote size={16} /> Bank Name
              </label>
              <Select
                value={form.bank_name}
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
          </div>

          {/* KANAN */}
          <div className="space-y-4">
            {/* POSITION */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <Briefcase size={16} /> Position
              </label>
              <Select
                value={form.position_id}
                onValueChange={(val) => handleChange('position_id', val)}
                disabled={!form.department_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder={positionLoading ? 'Loading...' : 'Pilih Posisi'} />
                </SelectTrigger>
                <SelectContent>
                  {positionLoading ? (
                    <SelectItem value="loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : position?.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      Tidak ada posisi
                    </SelectItem>
                  ) : (
                    position?.map((pos: any) => (
                      <SelectItem key={pos.id} value={pos.id}>
                        {pos.name} - {pos.position_level.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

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
                value={form.work_schedules_id ?? 'NONE'}
                onValueChange={(val) =>
                  handleChange('work_schedules_id', val === 'NONE' ? null : val)
                }
                disabled={workScheduleLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Jam Kerja" />
                </SelectTrigger>

                <SelectContent>
                  {/* NULL OPTION */}
                  <SelectItem value="NONE">Tidak ada</SelectItem>

                  {workSchedule?.map((w: any) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* START & END DATE */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Calendar size={16} /> Tanggal Mulai
                </label>
                <Input
                  type="date"
                  value={form.start_date || ''}
                  min="2000-01-01"
                  max={form.end_date || undefined}
                  onChange={(e) => handleChange('start_date', e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Calendar size={16} /> Tanggal Berakhir
                </label>
                <Input
                  type="date"
                  value={form.end_date || ''}
                  min={form.start_date || '2000-01-01'}
                  max="2100-12-31"
                  onChange={(e) => handleChange('end_date', e.target.value)}
                />
              </div>
            </div>

            {/* BANK ACCOUNT NO */}
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                <CreditCard size={16} /> Bank Account No
              </label>
              <Input
                type="text"
                value={form.bank_account_no}
                onChange={(e) => handleChange('bank_account_no', e.target.value)}
                placeholder="1234567890"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={form.has_annual_leave}
              onCheckedChange={(v) => handleChange('has_annual_leave', v)}
            />
            <span className="text-sm">Dapat Cuti Tahunan ?</span>
          </div>
        </div>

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

        {/* BUTTON FULL WIDTH */}
        <Button
          onClick={handleAddSubmit}
          className="mt-4 w-full py-2 text-base font-semibold"
          variant="black"
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              Creating...
            </div>
          ) : (
            'Buat Kontrak'
          )}
        </Button>
      </div>
    </div>
  );
}
