'use client';

import { AtSign } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Forgot() {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="w-full space-y-8">
      <div className="space-y-2 text-center">
        <h2 className="text-xs font-semibold tracking-[0.24em] text-gray-600">PERUSAHAAN DEMO</h2>
        <p className="text-xl font-semibold tracking-tight text-black">Forgot password</p>
        <p className="text-sm text-gray-600">
          Masukkan email terdaftar untuk menerima tautan pengaturan ulang kata sandi.
        </p>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="block text-sm leading-none font-semibold text-black">
            Email address
          </label>
          <Input
            type="email"
            variant="input-form"
            placeholder="user@example.invalid"
            iconRight={<AtSign className="size-[18px]" />}
            required
            autoComplete="email"
          />
        </div>

        <Button
          type="submit"
          variant="black"
          size="large"
          className="mt-1 w-full rounded-xl text-sm font-semibold tracking-wide"
        >
          Submit
        </Button>

        <div className="text-center text-xs font-semibold text-gray-500">
          <span>Remember your password? </span>
          <Link
            href="/login"
            className="font-semibold text-gray-800 underline underline-offset-[3px] hover:text-black"
          >
            Back to login
          </Link>
        </div>
      </form>
    </div>
  );
}
