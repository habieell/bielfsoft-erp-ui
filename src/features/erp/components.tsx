import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Inbox, RefreshCw } from 'lucide-react';
import { WorkRequest, requestStatus } from './workflow';
export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="erp-page-title">
      <div>
        <p className="erp-eyebrow">{eyebrow || 'WORKSPACE'}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function StatusBadge({ row }: { row: WorkRequest }) {
  const status = requestStatus(row);
  return (
    <span className={`erp-badge ${status.tone}`}>
      <i />
      {status.label}
    </span>
  );
}
export function EmptyState({
  title = 'Belum ada pengajuan',
  description = 'Pengajuan yang dibuat akan muncul di sini.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="erp-empty">
      <span>
        <Inbox size={25} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="erp-error" role="alert">
      <strong>Data belum dapat dimuat.</strong>
      <p>Coba muat ulang. Data kosong tidak berarti tidak ada transaksi.</p>
      <button className="erp-button secondary" onClick={retry}>
        <RefreshCw size={15} />
        Coba lagi
      </button>
    </div>
  );
}
export function BackLink({
  href = '/workspace/requests',
  children = 'Kembali ke pengajuan',
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} className="erp-back">
      <ArrowLeft size={15} />
      {children}
    </Link>
  );
}
export function ModuleLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link className="erp-module-link" href={href}>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <ArrowUpRight size={18} />
    </Link>
  );
}
