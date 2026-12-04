export type RequestKind = 'permit' | 'leave';
export type Approval = {
  approver_id: string;
  approver_level: string;
  status: string;
  step_order: number;
  note?: string;
  decided_at?: string;
  approver?: { first_name?: string; last_name?: string };
};
export type WorkRequest = {
  id: string;
  kind?: string;
  status: string;
  note?: string;
  created_at?: string;
  start_date?: string;
  end_date?: string;
  dates?: string[];
  type?: { name?: string; code?: string };
  requester?: { first_name?: string; last_name?: string; nip?: string };
  approvals?: Approval[];
  attachments?: { url: string; filename?: string }[];
};
export function nextApproval(row: WorkRequest): Approval | undefined {
  if (['APPROVED', 'REJECTED', 'CANCELED', 'CANCELLED'].includes(row.status)) return undefined;
  return [...(row.approvals || [])]
    .filter((a) => a.status === 'PENDING')
    .sort((a, b) => a.step_order - b.step_order)[0];
}
export function canDecide(row: WorkRequest, actorId?: string): boolean {
  return Boolean(actorId && nextApproval(row)?.approver_id === actorId);
}
export function requestStatus(row: WorkRequest): { label: string; tone: string } {
  if (row.status === 'APPROVED') return { label: 'Disetujui', tone: 'success' };
  if (row.status === 'REJECTED') return { label: 'Ditolak', tone: 'danger' };
  if (['CANCELED', 'CANCELLED'].includes(row.status))
    return { label: 'Dibatalkan', tone: 'neutral' };
  const next = nextApproval(row);
  return {
    label: next
      ? `Menunggu ${next.approver_level === 'HR' ? 'HR' : next.approver_level.toLowerCase()}`
      : 'Dalam proses',
    tone: 'warning',
  };
}
export function personName(person?: WorkRequest['requester']) {
  return [person?.first_name, person?.last_name].filter(Boolean).join(' ') || '—';
}
export function normalizeRequest(
  row: WorkRequest & { type_info?: WorkRequest['type'] }
): WorkRequest {
  return { ...row, type: row.type || row.type_info };
}
export function dateLabel(value?: string) {
  if (!value) return '—';
  const date = new Date(value.slice(0, 10) + 'T12:00:00');
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        date
      );
}
export function periodLabel(row: WorkRequest) {
  return row.dates?.length
    ? `${dateLabel(row.dates[0])}${row.dates.length > 1 ? ` · ${row.dates.length} hari` : ''}`
    : dateLabel(row.start_date);
}
export function safeReturnPath(value: string | null) {
  return value?.startsWith('/') && !value.startsWith('//') && !/[\\\u0000-\u001f\u007f]/.test(value)
    ? value
    : '/';
}
