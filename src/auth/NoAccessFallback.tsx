'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Home } from 'lucide-react';

export default function NoAccessFallback() {
  const router = useRouter();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <Image
        src="/images/no-access.png"
        alt="No Access"
        width={280}
        height={280}
        className="opacity-90"
      />

      <h2 className="text-xl font-semibold text-gray-900">Akses Dibatasi</h2>

      <p className="max-w-sm text-sm text-gray-500">
        Anda tidak memiliki izin untuk mengakses halaman ini. Silakan hubungi administrator jika
        merasa ini adalah kesalahan.
      </p>

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>

        <Button className="bg-black text-white" onClick={() => router.push('/')}>
          <Home className="h-4 w-4" />
          Dashboard
        </Button>
      </div>
    </div>
  );
}
