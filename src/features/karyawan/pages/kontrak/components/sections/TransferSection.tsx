'use client';

import React, { useState, useMemo } from 'react';
import { useGetUserContract, contractTransfer } from '@/api/contract';
import {
  useGetAllCompany,
  useGetAllOffice,
  useGetAllDepartments,
  useGetAllPosition,
  useGetAllWorkScheduleNonParam,
} from '@/api/company';

import { ContractTransfer } from '@/types/contract';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ComboboxField } from '@/components/ui/comobox-field';
import { Button } from '@/components/ui/button';
import { Building2, MapPin, Layers, Briefcase, ArrowLeft } from 'lucide-react';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';

/* =====================
   Component
===================== */

export default function TransferSection() {
  /* =====================
     DATA
  ===================== */
  const { users, usersLoading } = useGetUserContract();
  const alert = useAlert();
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  const [transfer, setTransfer] = useState<ContractTransfer>({
    company_id: undefined,
    office_id: undefined,
    department_id: undefined,
    position_id: undefined,
    attendance_mode: undefined,
    work_schedules_id: null,
  });

  const [submitting, setSubmitting] = useState(false);

  /* =====================
     DEPENDENT FETCH
  ===================== */
  const { company, companyLoading } = useGetAllCompany();
  const { office, officeLoading } = useGetAllOffice(transfer.company_id);
  const { departments, departmentLoading } = useGetAllDepartments(transfer.office_id);
  const { position, positionLoading } = useGetAllPosition(transfer.department_id);
  const { workSchedule } = useGetAllWorkScheduleNonParam();

  /* =====================
     SELECTED USER
  ===================== */
  const selectedUser = useMemo(
    () => users?.find((u) => u.id === selectedUserId),
    [users, selectedUserId]
  );

  const activeContract = selectedUser?.active_contract;

  /* =====================
     STATIC OPTIONS
  ===================== */
  const ATTENDANCE_MODES = [
    { label: 'Fleksibel', value: 'FLEXIBLE' },
    { label: 'Dijadwalkan', value: 'SCHEDULED' },
  ];

  /* =====================
     HANDLERS
  ===================== */
  const handleChange = <K extends keyof ContractTransfer>(field: K, value: ContractTransfer[K]) => {
    setTransfer((prev) => ({ ...prev, [field]: value }));
  };

  const handleConfirmTransfer = async () => {
    if (!activeContract?.id) return;

    alert.confirm('Yakin ingin melakukan transfer karyawan ini?', async () => {
      try {
        setSubmitting(true);

        const payload: Partial<ContractTransfer> = {
          company_id: transfer.company_id,
          office_id: transfer.office_id,
          department_id: transfer.department_id,
          position_id: transfer.position_id,
          attendance_mode: transfer.attendance_mode,
          work_schedules_id:
            transfer.work_schedules_id === 'NONE' ? null : transfer.work_schedules_id,
        };

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const result = await contractTransfer(activeContract.id, payload);

        if (result?.status === 'success' || result?.status === 200) {
          alert.success('Transfer karyawan berhasil.');

          setTimeout(() => {
            router.push(paths.karyawan.kontrak.root);
          }, 300);
        } else {
          throw new Error(result?.message || 'Gagal melakukan transfer.');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan saat transfer.');
      } finally {
        setSubmitting(false);
      }
    });
  };

  /* =====================
     RENDER
  ===================== */
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* ================= Header ================= */}
      <header className="flex items-start justify-between gap-4">
        {/* LEFT */}
        <div>
          <h1 className="text-2xl font-semibold">Transfer Employee</h1>
          <p className="text-muted-foreground text-sm">Transfer employee with active contract</p>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2">
          <Button variant="outline-general" onClick={() => router.back()}>
            <ArrowLeft size={18} />
            Kembali
          </Button>
        </div>
      </header>

      {/* ================= Employee Selector ================= */}
      <section className="space-y-3 rounded-lg border p-4">
        <h3 className="font-medium">Select Employee</h3>

        <ComboboxField
          items={users ?? []}
          value={selectedUserId}
          disabled={usersLoading}
          placeholder={usersLoading ? 'Loading employees...' : 'Pilih karyawan'}
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) => `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`}
          onChange={setSelectedUserId}
        />
      </section>

      {!selectedUser && (
        <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
          Select an employee to view active contract
        </div>
      )}

      {selectedUser && activeContract && (
        <>
          {/* ================= FROM ================= */}
          <section className="rounded-lg border p-4">
            <h3 className="mb-3 font-medium">From (Active Contract)</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Info label="Company" value={activeContract.company?.name} />
              <Info label="Office" value={activeContract.office?.name} />
              <Info label="Department" value={activeContract.department?.name} />
              <Info label="Position" value={activeContract.position?.name} />
            </div>
          </section>

          {/* ================= TO ================= */}
          <section className="space-y-4 rounded-lg border p-4">
            <h3 className="font-medium">To (New Assignment)</h3>

            <div className="grid grid-cols-2 gap-4">
              <SelectField
                icon={<Building2 size={16} />}
                label="Company"
                value={transfer.company_id}
                loading={companyLoading}
                options={company}
                onChange={(val) => {
                  handleChange('company_id', val);
                  handleChange('office_id', undefined);
                  handleChange('department_id', undefined);
                  handleChange('position_id', undefined);
                }}
              />

              <SelectField
                icon={<MapPin size={16} />}
                label="Office"
                value={transfer.office_id}
                loading={officeLoading}
                options={office}
                disabled={!transfer.company_id}
                onChange={(val) => {
                  handleChange('office_id', val);
                  handleChange('department_id', undefined);
                  handleChange('position_id', undefined);
                }}
              />

              <SelectField
                icon={<Layers size={16} />}
                label="Department"
                value={transfer.department_id}
                loading={departmentLoading}
                options={departments}
                disabled={!transfer.office_id}
                onChange={(val) => {
                  handleChange('department_id', val);
                  handleChange('position_id', undefined);
                }}
              />

              <SelectField
                icon={<Briefcase size={16} />}
                label="Position"
                value={transfer.position_id}
                loading={positionLoading}
                options={position?.map((p: any) => ({
                  value: p.id,
                  label: `${p.name}${p.position_level?.name ? ` • ${p.position_level.name}` : ''}`,
                }))}
                disabled={!transfer.department_id}
                onChange={(val) => handleChange('position_id', val)}
              />

              <SelectField
                label="Attendance Mode"
                value={transfer.attendance_mode}
                options={ATTENDANCE_MODES}
                onChange={(val) => handleChange('attendance_mode', val)}
              />

              <SelectField
                label="Jam Kerja"
                value={transfer.work_schedules_id ?? ''}
                options={[
                  { value: 'NONE', label: 'Tidak ada jadwal khusus' },
                  ...(workSchedule ?? []),
                ]}
                onChange={(val) => handleChange('work_schedules_id', val)}
              />
            </div>
          </section>

          {/* ================= FOOTER ================= */}
          <footer className="flex justify-end gap-3 pt-4">
            <Button onClick={handleConfirmTransfer} disabled={!transfer.position_id || submitting}>
              {submitting ? 'Processing...' : 'Confirm Transfer'}
            </Button>
          </footer>
        </>
      )}
    </div>
  );
}

/* =====================
   Helpers
===================== */

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="font-medium">{value || '-'}</div>
    </div>
  );
}

function SelectField({
  label,
  icon,
  value,
  options = [],
  loading = false,
  disabled = false,
  onChange,
}: {
  label: string;
  icon?: React.ReactNode;
  value?: string;
  options?: any[];
  loading?: boolean;
  disabled?: boolean;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-2 text-sm font-medium">
        {icon} {label}
      </label>

      <Select value={value ?? ''} onValueChange={onChange} disabled={disabled || loading}>
        <SelectTrigger>
          <SelectValue placeholder={loading ? 'Loading...' : `Pilih ${label}`} />
        </SelectTrigger>

        <SelectContent>
          {loading ? (
            <SelectItem value="loading" disabled>
              Loading...
            </SelectItem>
          ) : options.length === 0 ? (
            <SelectItem value="empty" disabled>
              Tidak ada data
            </SelectItem>
          ) : (
            options.map((opt, index) => {
              const optionValue = String(opt.value ?? opt.id ?? index);
              const optionLabel = opt.label ?? opt.name ?? opt.title ?? optionValue;

              return (
                <SelectItem key={optionValue} value={optionValue}>
                  {optionLabel}
                </SelectItem>
              );
            })
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
