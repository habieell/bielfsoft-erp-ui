'use client';

import { useAuthContext } from '@/auth/hooks';
import { useRouter, usePathname } from '@/routes/hooks';
import { useEffect } from 'react';

interface RoleGuardProps {
  allowed: string[];
  children: React.ReactNode;
}

export default function RoleGuard({ allowed, children }: RoleGuardProps) {
  const { user } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }

    if (!allowed.includes(user.role)) {
      console.warn(`Role ${user.role} unauthorized for ${pathname}`);
      router.replace('/unauthorized');
    }
  }, [user, allowed, pathname, router]);

  if (!user || !allowed.includes(user.role)) return null;

  return <>{children}</>;
}
