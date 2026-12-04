'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthContext } from '@/auth/hooks';
import { paths } from '@/routes/paths';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ArrowLeft, Upload } from 'lucide-react';
import Image from 'next/image';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { ICreateUserForm } from '@/types/employee';
import { createUsers } from '@/api/employee';
import { useRouter } from 'next/navigation';

export default function AddUserPage() {
  const { user } = useAuthContext();
  const alert = useAlert();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ICreateUserForm>({
    mode: 'onChange', // 🔹 VALIDASI JALAN SEBELUM SUBMIT
    defaultValues: {
      role: 'EMPLOYEE',
      gender: 'M',
      blood_type: 'O',
    },
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPreviewPhoto(URL.createObjectURL(file));
    }
  };

  const handleFormSubmit = async (data: ICreateUserForm) => {
    if (!data.first_name || !data.nip || !data.email || !data.password) {
      return alert.error('Mohon lengkapi semua field wajib.');
    }

    alert.confirm(
      `Apakah kamu yakin ingin menyimpan data karyawan ${data.first_name}?`,
      async () => {
        setLoading(true);

        try {
          // payload langsung tanpa photo_url manual
          const payload = {
            ...data,
            height: data.height ? parseFloat(data.height.toString()) : null,
            weight: data.weight ? parseFloat(data.weight.toString()) : null,
            photoFile, // serahkan ke createUsers untuk di-upload
          };

          const result = await createUsers(payload);

          const isSuccess =
            result?.code === 200 ||
            result?.code === 201 ||
            result?.status === 200 ||
            result?.status === 'success';

          if (isSuccess) {
            alert.success(result?.message || 'Data karyawan berhasil disimpan.');
            reset();
            setPhotoFile(null);
            setPreviewPhoto(null);
            setTimeout(() => {
              router.push(`${paths.karyawan.pusatData.root}`);
            }, 300);
          } else {
            alert.error(result?.message || 'Gagal menyimpan data.');
          }
        } catch (error: any) {
          alert.error(
            error?.response?.data?.message ||
              error?.message ||
              'Terjadi kesalahan saat menyimpan data.'
          );
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const toUpperCase = (value?: string) => (typeof value === 'string' ? value.toUpperCase() : value);

  function generateRandomPassword(length = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    return Array.from({ length }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join('');
  }

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Tambah User</h2>
        <Button variant="outline" onClick={() => history.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
      </div>

      {/* FORM WRAPPER */}
      <Card className="border-t-4 border-black p-6 shadow-sm">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
          {/* ==================== INFORMASI DASAR ==================== */}
          <section>
            <h3 className="mb-4 text-lg font-semibold text-gray-800">🧍 Informasi Dasar</h3>
            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              {/* Foto */}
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
                    className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black text-white shadow hover:bg-gray-800"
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
                <p className="text-xs text-gray-500">Klik ikon untuk mengganti foto</p>
              </div>

              {/* Form fields */}
              <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <InputField
                  label="Nama Depan"
                  required
                  uppercase
                  {...register('first_name', {
                    setValueAs: toUpperCase,
                  })}
                />
                <InputField
                  label="Nama Belakang"
                  uppercase
                  {...register('last_name', { setValueAs: toUpperCase })}
                />
                <InputField label="Nama Panggilan" uppercase {...register('nickname')} />
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    NIP <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-gray-700">
                      NIP-
                    </span>

                    <Input
                      {...register('nip', {
                        setValueAs: (v) => (v ? String(v).toUpperCase() : v),
                      })}
                      className="pl-16"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <InputField label="Email" type="email" required {...register('email')} />
                <div className="space-y-1">
                  <InputField
                    label="Password"
                    type="password"
                    required
                    error={errors.password?.message}
                    {...register('password', {
                      required: 'Password wajib diisi',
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
                        setValue('password', randomPassword, { shouldValidate: true });
                      }}
                      className="text-xs text-gray-500 underline hover:text-black"
                    >
                      Generate random password
                    </button>
                  </div>
                </div>
                <InputField
                  label="Tempat Lahir"
                  uppercase
                  {...register('birth_place', { setValueAs: toUpperCase })}
                />
                <InputField
                  label="Tanggal Lahir"
                  type="date"
                  max="2006-12-31"
                  {...register('birth_date')}
                />

                {/* Gender */}
                <SelectField
                  name="gender"
                  label="Jenis Kelamin"
                  options={[
                    { id: 'F', name: 'PEREMPUAN' },
                    { id: 'M', name: 'LAKI - LAKI' },
                  ]}
                  control={control}
                />

                {/* Blood Type */}
                <SelectField
                  name="blood_type"
                  label="Golongan Darah"
                  options={[
                    { id: 'A', name: 'A' },
                    { id: 'B', name: 'B' },
                    { id: 'AB', name: 'AB' },
                    { id: 'O', name: 'O' },
                  ]}
                  control={control}
                />

                {/* Marital Status */}
                {/* <SelectField
                  name="marital_status"
                  label="Status Pernikahan"
                  options={[
                    { id: 'SINGLE', name: 'Belum Menikah' },
                    { id: 'MARRIED', name: 'Menikah' },
                    { id: 'DIVORCED', name: 'Cerai' },
                    { id: 'WIDOWED', name: 'Duda / Janda' },
                  ]}
                  control={control}
                /> */}

                {/* Height & Weight */}
                <InputField label="Tinggi Badan (cm)" type="number" {...register('height')} />
                <InputField label="Berat Badan (kg)" type="number" {...register('weight')} />

                {/* Role (hanya untuk ADMIN) */}
                {user?.role === 'ADMIN' && (
                  <SelectField
                    name="role"
                    label="Role"
                    options={[
                      { id: 'ADMIN', name: 'Admin' },
                      { id: 'HR', name: 'HR' },
                      { id: 'FINANCE', name: 'Finance' },
                      { id: 'EMPLOYEE', name: 'Employee' },
                    ]}
                    control={control}
                  />
                )}
              </div>
            </div>
          </section>

          {/* ==================== BUTTONS ==================== */}
          <section className="border-t pt-6">
            <div className="flex flex-col justify-end gap-3 sm:flex-row">
              <Button
                type="submit"
                disabled={loading}
                className="bg-black text-white hover:bg-gray-800"
              >
                {loading ? 'Menyimpan...' : 'Simpan Data'}
              </Button>
            </div>
          </section>
        </form>
      </Card>
    </div>
  );
}

// ------------------- Helper Components -------------------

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
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div>
          <label className="text-sm font-medium text-gray-700">{label}</label>
          <Select onValueChange={field.onChange} value={field.value}>
            <SelectTrigger>
              <SelectValue placeholder={label} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o: any) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    />
  );
}
