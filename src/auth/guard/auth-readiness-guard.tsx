// src/auth/guard/auth-readiness-guard.tsx
'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthReadiness } from '../hooks/use-auth-readiness';
import { useAuthContext } from '../hooks/use-auth-context';
import { paths } from '@/routes/paths';

export default function AuthReadinessGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const { readiness, checking } = useAuthReadiness();
  const { authenticated } = useAuthContext();

  const isOnboardingPage = pathname.startsWith(paths.universal.onBoarding);

  useEffect(() => {
    if (!authenticated) return;
    if (checking) return;
    if (readiness === 'REQUIRE_NIP' && !isOnboardingPage) {
      router.replace(paths.universal.onBoarding);
      return;
    }
    if (readiness === 'READY' && isOnboardingPage) {
      router.replace(paths.universal.home); // '/'
      return;
    }
  }, [authenticated, checking, readiness, isOnboardingPage, router]);

  if (checking) return null;
  if (
    (readiness === 'REQUIRE_NIP' && !isOnboardingPage) ||
    (readiness === 'READY' && isOnboardingPage)
  ) {
    return null;
  }

  return <>{children}</>;
}
