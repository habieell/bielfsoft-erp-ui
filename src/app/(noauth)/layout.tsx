import { NonAuthGuard } from '@/auth/guard';
import NoAuthLayout from '@/layout/no-auth';

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <NonAuthGuard>
      <NoAuthLayout>{children}</NoAuthLayout>
    </NonAuthGuard>
  );
}
