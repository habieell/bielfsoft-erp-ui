'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Password() {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="w-full space-y-8">
      <div className="space-y-2 text-center">
        <h2 className="text-xs font-semibold tracking-[0.24em] text-gray-600">PERUSAHAAN DEMO</h2>
        <p className="text-xl font-semibold tracking-tight text-black">Set new password</p>
        <p className="text-sm text-gray-600">
          Kata sandi baru harus minimal 8 karakter dan menggabungkan huruf, angka, dan simbol.
        </p>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="space-y-3">
          <div className="space-y-2">
            <label className="block text-sm leading-none font-semibold text-black">Password</label>
            <Input
              type="password"
              variant="input-form"
              placeholder="Abc*********"
              required
              autoComplete="new-password"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-danger h-1 flex-1 rounded-full" />
            <span className="bg-warning h-1 flex-1 rounded-full" />
            <span className="h-1 flex-1 rounded-full bg-gray-300" />
          </div>
          <p className="text-xs font-medium text-gray-500">
            Gunakan minimal satu huruf besar, satu angka, dan satu karakter khusus.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-sm leading-none font-semibold text-black">
            Confirm password
          </label>
          <Input
            type="password"
            variant="input-form"
            placeholder="Abc*********"
            required
            autoComplete="new-password"
          />
        </div>

        <Button
          type="submit"
          variant="black"
          size="large"
          className="mt-1 w-full rounded-xl text-sm font-semibold tracking-wide"
        >
          Reset password
        </Button>

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 text-sm font-semibold text-gray-800 hover:text-black"
        >
          <ArrowLeft className="size-[18px]" />
          Back to login
        </Link>
      </form>
    </div>
  );
}
