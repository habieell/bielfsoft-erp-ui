// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/providers/providers';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Bielsoft ERP — Enterprise Workspace',
  description:
    'Platform ERP Modular Terintegrasi untuk HR, Rekrutmen, Absensi, Payroll, dan Finance.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="scroll-smooth" suppressHydrationWarning>
      <body className="min-h-dvh overflow-x-hidden bg-white text-sm/[22px] text-gray-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
