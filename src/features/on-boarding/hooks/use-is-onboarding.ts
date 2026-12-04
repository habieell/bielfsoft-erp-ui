'use client';

import { usePathname } from 'next/navigation';

export function useIsOnboarding() {
  const pathname = usePathname();
  return pathname === '/on-boarding' || pathname.startsWith('/on-boarding/');
}
