'use client';

import Image from 'next/image';
import React from 'react';

const LOGO_LEFT = '/branding/jkerp-mark.png';
const LOGO_RIGHT = '/branding/jkerp-mark.png';

export default function Header() {
  return (
    <div className="mb-5 grid grid-cols-[160px_1fr_160px] items-center">
      {/* kiri */}
      <div className="flex justify-start">
        <Image
          src={LOGO_LEFT}
          alt="Logo kiri"
          width={140}
          height={40}
          className="h-10 object-contain"
        />
      </div>

      {/* tengah (true center) */}
      <div className="text-center">
        <div className="text-base font-bold tracking-widest">JKerp</div>
        <div className="text-xs tracking-widest">PERUSAHAAN DEMO</div>
      </div>

      {/* kanan */}
      <div className="flex justify-end">
        <Image
          src={LOGO_RIGHT}
          alt="Logo kanan"
          width={140}
          height={40}
          className="h-10 object-contain"
        />
      </div>
    </div>
  );
}
