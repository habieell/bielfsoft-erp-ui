import WorkspaceShell from '@/features/erp/WorkspaceShell';
import { AuthGuard, AuthReadiness } from '@/auth/guard';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AuthReadiness>
        <WorkspaceShell>{children}</WorkspaceShell>
      </AuthReadiness>
    </AuthGuard>
  );
}
