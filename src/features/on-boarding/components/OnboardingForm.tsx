'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowRightFromLine } from 'lucide-react';

type Props = {
  onSubmit: (nip: string) => void;
};

export default function OnboardingForm({ onSubmit }: Props) {
  const [nipNumber, setNipNumber] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNipNumber(e.target.value);
  };

  const handleSubmit = () => {
    if (!nipNumber.trim()) return;
    const formattedNip = nipNumber.trim();
    onSubmit(formattedNip);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1 text-center">
        <h2 className="text-lg font-semibold">Masukkan NIP Anda</h2>
        <p className="text-muted-foreground text-sm">Harap dilengkapi untuk melanjutkan</p>
      </div>

      <div className="space-y-1.5">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-gray-500">
            NIP-
          </span>

          <Input
            value={nipNumber}
            onChange={handleChange}
            placeholder="XXXX"
            className="pl-16"
            autoComplete="off"
          />
        </div>
      </div>

      <Button onClick={handleSubmit} disabled={!nipNumber} className="w-full gap-2" variant="black">
        Lanjut
        <ArrowRightFromLine className="h-4 w-4" />
      </Button>
    </div>
  );
}
