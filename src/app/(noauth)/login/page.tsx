'use client';

import React, { useMemo, useState } from 'react';
import { AtSign, Eye, EyeOff, Loader2, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { useAuthContext } from '@/auth/hooks';
import { safeReturnPath } from '@/features/erp/workflow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Page() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get('next');

  const { login } = useAuthContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    return !!email.trim() && !!password.trim() && !loading;
  }, [email, password, loading]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
      if (nextUrl) router.replace(safeReturnPath(nextUrl));
      else router.replace('/');
    } catch (err: any) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          'Login gagal, periksa kembali email/password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full px-1 py-10 lg:py-0">
      {/* Card */}
      <div className="erp-login-card mx-auto w-full max-w-[420px] bg-white p-6 sm:p-8">
        {/* Header */}
        <div className="space-y-2 text-center">
          <h2 className="text-[10px] font-semibold tracking-[0.28em] text-gray-600">
            JKerp WORKSPACE
          </h2>
          <p className="text-xl font-semibold tracking-tight text-black sm:text-2xl">
            Masuk ke ruang kerja
          </p>
          <p className="text-sm leading-relaxed text-gray-600">
            Kelola pekerjaan dan proses bisnis Anda dari satu tempat.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleLogin}>
          <div className="space-y-2">
            <label
              htmlFor="login-email"
              className="block text-sm leading-none font-semibold text-black"
            >
              Email kerja
            </label>
            <Input
              id="login-email"
              type="email"
              variant="input-form"
              placeholder="Masukkan email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              iconRight={<AtSign className="size-[18px]" />}
              required
              autoComplete="username"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="login-password"
              className="block text-sm leading-none font-semibold text-black"
            >
              Password
            </label>

            <Input
              id="login-password"
              type={showPwd ? 'text' : 'password'}
              variant="input-form"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              // ✅ override icon kanan biar ga dobel
              iconRight={
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="inline-flex items-center justify-center rounded-xl p-2 text-black/55 transition hover:bg-black/[0.04] hover:text-black focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none"
                  aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </div>

          {error && (
            <div className="border-danger/20 bg-danger-light text-danger flex items-start gap-2 rounded-2xl border px-3 py-2.5">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p className="text-xs leading-relaxed font-semibold">{error}</p>
            </div>
          )}

          <div className="flex items-center justify-end text-xs font-semibold">
            <Link
              href="/forgot"
              className="text-gray underline underline-offset-[3px] hover:text-black"
            >
              Lupa password?
            </Link>
          </div>

          <Button
            type="submit"
            variant="black"
            size="large"
            className="w-full rounded-2xl text-sm font-semibold tracking-wide"
            disabled={!canSubmit}
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                <span>Logging in...</span>
              </div>
            ) : (
              'Login'
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
