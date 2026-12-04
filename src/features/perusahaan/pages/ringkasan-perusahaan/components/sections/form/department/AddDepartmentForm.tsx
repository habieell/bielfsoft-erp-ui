import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { CreateDepartmentForm } from '@/types/company';
import { useGetEmployeesWithActiveContract } from '@/api/contract';
import { getLocal } from '@/utils/clientStorage';
import { Label } from '@/components/ui/label';
import { ComboboxField } from '@/components/ui/comobox-field';

interface AddDepartmentFormProps {
  officeId: string;
  formData?: CreateDepartmentForm;
  onChange?: (data: CreateDepartmentForm) => void;
}

const STORAGE_KEY = 'add_department_form';

export default function AddDepartmentForm({
  officeId,
  formData,
  onChange,
}: AddDepartmentFormProps) {
  const [form, setForm] = useState<CreateDepartmentForm>({
    name: '',
    office_id: officeId,
    supervisor_id: null,
    manager_id: null,
    director_id: null,
    ...formData,
  });

  /**
   * 🔹 Ambil USER AKTIF berdasarkan office
   */
  const { employees, employeesLoading } = useGetEmployeesWithActiveContract();
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<string>();
  const [selectedDirectorId, setSelectedDirectorId] = useState<string>();
  const [selectedManagerId, setSelectedManagerId] = useState<string>();

  /**
   * 🔹 Helper: exclude user yang sudah dipilih
   * (AMAN untuk string | null | undefined)
   */
  /**
   * 🔹 Filter user per Select (tidak boleh dobel)
   */

  /**
   * 🔹 Load dari localStorage
   */
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (!saved) return;

    try {
      const parsed: CreateDepartmentForm = JSON.parse(saved);
      setForm((prev) => ({
        ...prev,
        ...parsed,
        office_id: officeId,
      }));
    } catch {
      console.warn('Gagal parse data form dari localStorage');
    }
  }, [officeId]);

  /**
   * 🔹 Simpan & kirim ke parent
   */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof CreateDepartmentForm, value: string | null) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Nama Department */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Department</label>
        <Input
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama department"
        />
      </div>

      {/* Supervisor */}
      <div>
        <Label>Supervisor</Label>
        <ComboboxField
          items={employees ?? []}
          value={selectedSupervisorId}
          disabled={employeesLoading}
          placeholder={employeesLoading ? 'Loading employees...' : 'Pilih Supervisor'}
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) => `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`}
          onChange={(val) => {
            setSelectedSupervisorId(val); // update combobox state
            handleChange('supervisor_id', val); // update form
          }}
        />
      </div>

      {/* Manager */}
      <div>
        <Label>Manager</Label>
        <ComboboxField
          items={employees ?? []}
          value={selectedManagerId}
          disabled={employeesLoading}
          placeholder={employeesLoading ? 'Loading employees...' : 'Pilih Manager'}
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) => `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`}
          onChange={(val) => {
            setSelectedManagerId(val); // update combobox state
            handleChange('manager_id', val); // update form
          }}
        />
      </div>

      {/* Director */}
      <div>
        <Label>Direktur</Label>
        <ComboboxField
          items={employees ?? []}
          value={selectedDirectorId}
          disabled={employeesLoading}
          placeholder={employeesLoading ? 'Loading employees...' : 'Pilih Direktur'}
          searchPlaceholder="Cari nama / NIP..."
          getValue={(u) => u.id}
          getLabel={(u) => `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`}
          onChange={(val) => {
            setSelectedDirectorId(val); // update combobox state
            handleChange('director_id', val); // update form
          }}
        />
      </div>
    </div>
  );
}
