'use client';

import React, { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Upload, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuthContext } from '@/auth/hooks';
import { UpdateUser, useGetUserById } from '@/api/employee';
import type { EmployeeEditBasicForm } from '@/types/employee';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { paths } from '@/routes/paths';

interface Props {
  DataId: string;
}

export default function HrEditEmployeeForm({ DataId }: Props) {
  const alert = useAlert();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const { user: editedUser, userError } = useGetUserById(DataId);
  const { user: authUser } = useAuthContext();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<EmployeeEditBasicForm>({
    mode: 'onChange',
    defaultValues: {},
  });

  const [initialData, setInitialData] = useState<EmployeeEditBasicForm | null>(null);

  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T) => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  useEffect(() => {
    if (userError) {
      alert.error('Gagal mengambil data user');
      return;
    }

    if (editedUser) {
      const normalized: EmployeeEditBasicForm = {
        email: editedUser.auth.email ?? '',
        role: editedUser.role ?? 'EMPLOYEE',
        nip: editedUser.nip ?? '',
        first_name: editedUser.first_name ?? '',
        last_name: editedUser.last_name ?? undefined,
        nickname: editedUser.nickname ?? undefined,
        gender: editedUser.gender ?? undefined,
        birth_place: editedUser.birth_place ?? undefined,
        birth_date: editedUser.birth_date?.split('T')[0],
        blood_type: editedUser.blood_type ?? undefined,
        height: editedUser.height,
        weight: editedUser.weight,
        photo_url: editedUser.photo_url ?? null,
      };

      reset(normalized);
      setInitialData(normalized);
      setPreviewPhoto(editedUser.photo_url || null);
      setPhotoFile(null);
    }
  }, [editedUser, userError, reset, alert]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPreviewPhoto(URL.createObjectURL(file));
    }
  };

  const nullableFields = new Set([
    'last_name',
    'nickname',
    'birth_place',
    'blood_type',
    'height',
    'weight',
    'gender',
    'birth_date',
  ]);

  const cleanPayload = (obj: Record<string, any>) => {
    const result: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      if (value === undefined) continue;

      if (value === '') {
        if (nullableFields.has(key)) {
          result[key] = null;
        }
        continue;
      }

      result[key] = value;
    }

    return result;
  };

  const handleFormSubmit = async (data: EmployeeEditBasicForm) => {
    alert.confirm(`Yakin ingin memperbarui data ${data.first_name}?`, async () => {
      try {
        setLoading(true);
        if (!initialData) return;

        const changedOnly = getChangedFields(data, initialData);

        const payload: Partial<EmployeeEditBasicForm> & { photoFile?: File | null } = cleanPayload({
          ...changedOnly,
          birth_date: formatDateOnly(changedOnly.birth_date),
        });

        if (photoFile) payload.photoFile = photoFile;

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const result = await UpdateUser(DataId, payload);

        if (result?.status === 200 || result?.status === 'success') {
          alert.success(result.message || 'Data karyawan berhasil diperbarui.');
          setTimeout(() => {
            router.push(`${paths.karyawan.pusatData.root}/${DataId}`);
          }, 300);
        } else {
          throw new Error(result?.message || 'Gagal memperbarui data.');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan. Coba lagi.');
      } finally {
        setLoading(false);
      }
    });
  };

  function generateRandomPassword(length = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    return Array.from({ length }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join('');
  }

  const toUpperCase = (value?: string) => (typeof value === 'string' ? value.toUpperCase() : value);

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Ubah Informasi Dasar</h2>
        <Button variant="outline-general" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
      </div>

      <Card className="border-t-4 border-black p-6 shadow-sm">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
          <section>
            <h3 className="mb-4 text-lg font-semibold">🧍 Informasi Dasar</h3>

            <div className="flex flex-col gap-6 md:flex-row">
              {/* FOTO */}
              <div className="flex flex-col items-center gap-3 md:w-1/4">
                <div className="relative">
                  <Image
                    src={previewPhoto || '/images/avatar.svg'}
                    alt="Preview"
                    width={128}
                    height={128}
                    className="h-32 w-32 rounded-xl border object-cover shadow-sm"
                  />
                  <label
                    htmlFor="photo_url"
                    className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black text-white"
                  >
                    <Upload className="h-4 w-4" />
                  </label>
                  <Input
                    id="photo_url"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* FORM */}
              <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <InputField label="Email" type="email" required {...register('email')} />

                {authUser?.role === 'ADMIN' && (
                  <SelectField
                    label="Role"
                    name="role"
                    control={control}
                    options={[
                      { id: 'ADMIN', name: 'Admin' },
                      { id: 'HR', name: 'HR' },
                      { id: 'FINANCE', name: 'Finance' },
                      { id: 'EMPLOYEE', name: 'Employee' },
                    ]}
                  />
                )}

                {/* 🔐 PASSWORD (EDIT + GENERATE) */}
                <div className="space-y-1">
                  <InputField
                    label="Password"
                    type="password"
                    error={errors.password?.message}
                    {...register('password', {
                      minLength: {
                        value: 6,
                        message: 'Password minimal 6 karakter',
                      },
                    })}
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const randomPassword = generateRandomPassword(6);
                        setValue('password', randomPassword, {
                          shouldValidate: true,
                        });
                      }}
                      className="text-xs text-gray-500 underline hover:text-black"
                    >
                      Generate random password
                    </button>
                  </div>
                </div>

                <InputField
                  label="Nama Depan"
                  required
                  uppercase
                  {...register('first_name', { setValueAs: toUpperCase })}
                />
                <InputField
                  label="Nama Belakang"
                  uppercase
                  {...register('last_name', { setValueAs: toUpperCase })}
                />
                <InputField
                  label="Nama Panggilan"
                  uppercase
                  {...register('nickname', { setValueAs: toUpperCase })}
                />
                <InputField label="NIP" required {...register('nip')} />
                <InputField
                  label="Tempat Lahir"
                  uppercase
                  {...register('birth_place', { setValueAs: toUpperCase })}
                />
                <InputField label="Tanggal Lahir" type="date" {...register('birth_date')} />

                <SelectField
                  label="Jenis Kelamin"
                  name="gender"
                  control={control}
                  options={[
                    { id: 'M', name: 'Laki-laki' },
                    { id: 'F', name: 'Perempuan' },
                  ]}
                />

                <SelectField
                  label="Golongan Darah"
                  name="blood_type"
                  control={control}
                  options={[
                    { id: 'A', name: 'A' },
                    { id: 'B', name: 'B' },
                    { id: 'AB', name: 'AB' },
                    { id: 'O', name: 'O' },
                  ]}
                />

                <InputField
                  label="Tinggi Badan (cm)"
                  type="number"
                  {...register('height', { valueAsNumber: true })}
                />

                <InputField
                  label="Berat Badan (kg)"
                  type="number"
                  {...register('weight', { valueAsNumber: true })}
                />
              </div>
            </div>
          </section>

          <section className="flex justify-end gap-3 border-t pt-6">
            <Button type="submit" disabled={loading} className="bg-black text-white">
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </section>
        </form>
      </Card>
    </div>
  );
}

/* ===== Helpers ===== */

function InputField({ label, type = 'text', required, error, uppercase = false, ...rest }: any) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <Input
        type={type}
        {...rest}
        autoComplete={type === 'password' ? 'new-password' : 'off'}
        className={uppercase ? 'uppercase' : ''}
      />

      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

function SelectField({ name, label, options, control }: any) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select onValueChange={field.onChange} value={field.value || ''}>
            <SelectTrigger>
              <SelectValue placeholder={`Pilih ${label}`} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o: any) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </div>
  );
}

const formatDateOnly = (date?: string) => {
  if (!date) return undefined;
  return date.split('T')[0];
};
