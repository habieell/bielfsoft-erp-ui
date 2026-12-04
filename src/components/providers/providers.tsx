'use client';

import { useState, useEffect } from 'react';
import { HeroUIProvider } from '@heroui/react';
import { OverlayProvider } from '@react-aria/overlays';
import { AuthProvider, AuthReadinessProvider } from '@/auth/context/jwt';
import { PermissionProvider } from '@/auth/permission/permission.provider';
import { ProgressBar } from '@/components/progress-bar';
import { ToastContainer } from 'react-toastify';
import { AlertProvider } from './alert-dialog-global';
import { SplashScreen } from '@/components/animate/loading-screen';

export function Providers({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AlertProvider>
      <OverlayProvider>
        <HeroUIProvider>
          <AuthProvider>
            <AuthReadinessProvider>
              <PermissionProvider>
                <ProgressBar>
                  {children}
                  <ToastContainer position="top-right" autoClose={3000} />
                  {loading && <SplashScreen show={true} />}
                </ProgressBar>
              </PermissionProvider>
            </AuthReadinessProvider>
          </AuthProvider>
        </HeroUIProvider>
      </OverlayProvider>
    </AlertProvider>
  );
}
