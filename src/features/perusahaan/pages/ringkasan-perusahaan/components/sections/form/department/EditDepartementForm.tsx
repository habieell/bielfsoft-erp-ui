'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { EditDepartmentForm as EditDepartmentFormType } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ComboboxField } from '@/components/ui/comobox-field';
import { useGetEmployeesWithActiveContract } from '@/api/contract';
import { IComboUser } from '@/types/employee';

interface Props {
  officeId: string;
  formData?: EditDepartmentFormType;
  onChange?: (data: EditDepartmentFormType) => void;
}

const NULL_OPTION_ID = '__NULL__';

export default function EditDepartmentForm({ officeId, formData, onChange }: Props) {
  /* =========================
     STATE
  ========================= */
  const [form, setForm] = useState<EditDepartmentFormType>({
    id: undefined,
    name: '',
    office_id: officeId,
    supervisor_id: null,
    manager_id: null,
    director_id: null,
  });

  // combobox UI state
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<string>();
  const [selectedManagerId, setSelectedManagerId] = useState<string>();
  const [selectedDirectorId, setSelectedDirectorId] = useState<string>();

  const { employees, employeesLoading } = useGetEmployeesWithActiveContract();

  /* =========================
     INIT FROM formData
  ========================= */
  useEffect(() => {
    if (!formData) return;

    setForm({
      id: formData.id,
      name: formData.name ?? '',
      office_id: officeId,
      supervisor_id: formData.supervisor_id ?? null,
      manager_id: formData.manager_id ?? null,
      director_id: formData.director_id ?? null,
    });

    // sync ke combobox
    setSelectedSupervisorId(formData.supervisor_id ?? undefined);
    setSelectedManagerId(formData.manager_id ?? undefined);
    setSelectedDirectorId(formData.director_id ?? undefined);
  }, [formData, officeId]);

  /* =========================
     EMIT TO PARENT
  ========================= */
  useEffect(() => {
    if (!form.id) return;
    onChange?.(form);
  }, [form, onChange]);

  /* =========================
     HELPERS
  ========================= */
  const handleChange = (field: keyof EditDepartmentFormType, value: string | null) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // cegah 1 user pegang 2 role
  function filterByOtherRoles(
    list: IComboUser[] | undefined,
    excludeIds: (string | null | undefined)[]
  ) {
    const excluded = new Set(excludeIds.filter((id): id is string => Boolean(id)));
    return list?.filter((u) => !excluded.has(u.id)) ?? [];
  }
  // inject opsi "Tidak Ada"
  function withNullOption(list: IComboUser[]) {
    return [
      {
        id: NULL_OPTION_ID,
        nip: '',
        first_name: 'Tidak Ada',
        last_name: '',
        contract_type: '',
      },
      ...list,
    ];
  }

  /* =========================
     OPTIONS PER ROLE
  ========================= */
  const supervisorUsers = useMemo(() => {
    const base = filterByOtherRoles(employees, [form.manager_id, form.director_id]);
    const list = base;
    if (form.supervisor_id) {
      const exists = list.some((u) => u.id === form.supervisor_id);
      if (!exists) {
        const currentUser = employees?.find((u) => u.id === form.supervisor_id);
        if (currentUser) list.unshift(currentUser);
      }
    }
    return withNullOption(list);
  }, [employees, form.manager_id, form.director_id, form.supervisor_id]);

  const managerUsers = useMemo(() => {
    const base = filterByOtherRoles(employees, [form.supervisor_id, form.director_id]);

    // inline logic withCurrentUser
    const list = [...base];
    if (form.manager_id) {
      const exists = list.some((u) => u.id === form.manager_id);
      if (!exists) {
        const currentUser = employees?.find((u) => u.id === form.manager_id);
        if (currentUser) list.unshift(currentUser);
      }
    }

    return withNullOption(list);
  }, [employees, form.supervisor_id, form.director_id, form.manager_id]);

  const directorUsers = useMemo(() => {
    const base = filterByOtherRoles(employees, [form.supervisor_id, form.manager_id]);

    // inline logic withCurrentUser
    const list = [...base];
    if (form.director_id) {
      const exists = list.some((u) => u.id === form.director_id);
      if (!exists) {
        const currentUser = employees?.find((u) => u.id === form.director_id);
        if (currentUser) list.unshift(currentUser);
      }
    }

    return withNullOption(list);
  }, [employees, form.supervisor_id, form.manager_id, form.director_id]);

  /* =========================
     RENDER
  ========================= */
  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Nama */}
      <div>
        <Label>Nama Department</Label>
        <Input value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
      </div>

      {/* Supervisor */}
      <div>
        <Label>Supervisor</Label>
        <ComboboxField
          items={supervisorUsers}
          value={selectedSupervisorId ?? NULL_OPTION_ID}
          disabled={employeesLoading}
          placeholder="Pilih Supervisor"
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) =>
            u.id === NULL_OPTION_ID
              ? 'Tidak Ada'
              : `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`
          }
          onChange={(val) => {
            const realVal = val === NULL_OPTION_ID ? null : val;
            setSelectedSupervisorId(realVal ?? undefined);
            handleChange('supervisor_id', realVal);
          }}
        />
      </div>

      {/* Manager */}
      <div>
        <Label>Manager</Label>
        <ComboboxField
          items={managerUsers}
          value={selectedManagerId ?? NULL_OPTION_ID}
          disabled={employeesLoading}
          placeholder="Pilih Manager"
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) =>
            u.id === NULL_OPTION_ID
              ? 'Tidak Ada'
              : `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`
          }
          onChange={(val) => {
            const realVal = val === NULL_OPTION_ID ? null : val;
            setSelectedManagerId(realVal ?? undefined);
            handleChange('manager_id', realVal);
          }}
        />
      </div>

      {/* Director */}
      <div>
        <Label>Direktur</Label>
        <ComboboxField
          items={directorUsers}
          value={selectedDirectorId ?? NULL_OPTION_ID}
          disabled={employeesLoading}
          placeholder="Pilih Direktur"
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) =>
            u.id === NULL_OPTION_ID
              ? 'Tidak Ada'
              : `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`
          }
          onChange={(val) => {
            const realVal = val === NULL_OPTION_ID ? null : val;
            setSelectedDirectorId(realVal ?? undefined);
            handleChange('director_id', realVal);
          }}
        />
      </div>
    </div>
  );
}
