'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, Calendar, FileText, User, ShieldCheck, Clock, XCircle } from 'lucide-react';

import { useGetCheckApproval } from '@/api/public';

interface Props {
  id: string;
}

export default function CheckApproval({ id }: Props) {
  const { checkApproval, checkApprovalError, checkApprovalLoading } = useGetCheckApproval(id);

  /* ================= Loading ================= */

  if (checkApprovalLoading) {
    return <div className="p-10 text-center text-white">Loading Verification...</div>;
  }

  /* ================= Not Found ================= */

  if (checkApprovalError || !checkApproval) {
    return <div className="p-10 text-center text-red-500">Data tidak ditemukan</div>;
  }

  const { approval, request } = checkApproval;

  /* ================= Status Logic ================= */

  const isApproved = request.status === 'APPROVED';
  const isPending = request.status === 'SUBMITTED';
  const isRejected = request.status === 'REJECTED';

  /* ================= UI ================= */

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* STATUS BESAR */}

        <StatusBanner approved={isApproved} pending={isPending} rejected={isRejected} />
        <Card style={styles.card}>
          <CardContent style={styles.cardContent}>
            <div style={styles.cardHeader}>
              <ShieldCheck color="#34d399" />

              <h2>Status Approval</h2>

              <Badge style={styles.badgeGreen}>{approval.status}</Badge>
            </div>

            <Separator />

            <div style={styles.grid}>
              <Info label="Level" value={approval.level} />

              <Info label="Catatan" value={approval.note || '-'} />

              <Info
                label="Diputuskan"
                value={
                  approval.decided_at
                    ? new Date(approval.decided_at).toLocaleString('id-ID')
                    : 'Belum diputuskan'
                }
              />

              <Info
                label="Approver"
                value={`${approval.approver.first_name} ${approval.approver.last_name} (${approval.approver.nip})`}
              />
            </div>
          </CardContent>
        </Card>

        {/* REQUEST CARD */}

        <Card style={styles.card}>
          <CardContent style={styles.cardContent}>
            <div style={styles.cardHeader}>
              <FileText color="#38bdf8" />

              <h2>Request Detail</h2>

              <Badge style={styles.badgeBlue}>{request.status}</Badge>
            </div>

            <Separator />

            <div style={styles.grid}>
              <Info
                icon={<User size={14} />}
                label="Pemohon"
                value={`${request.requester.first_name} ${request.requester.last_name} (${request.requester.nip})`}
              />

              <Info label="Jenis" value={request.type.name} />

              <Info
                icon={<Calendar size={14} />}
                label="Tanggal"
                value={`${request.start_date} s/d ${request.end_date}`}
              />

              <Info icon={<Clock size={14} />} label="Durasi" value={`${request.minutes} menit`} />

              <div style={{ gridColumn: 'span 2' }}>
                <p style={styles.label}>Catatan Request</p>

                <p>{request.note || '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FOOTER */}

        <FooterStatus approved={isApproved} pending={isPending} rejected={isRejected} />
      </div>
    </div>
  );
}

/* ================= STATUS BANNER ================= */

function StatusBanner({ approved, pending, rejected }: any) {
  return (
    <div style={styles.statusBanner}>
      {approved && (
        <>
          <CheckCircle2 size={48} color="#34d399" />

          <h2 style={{ color: '#34d399' }}>VERIFIED</h2>
        </>
      )}

      {pending && (
        <>
          <Clock size={48} color="#fbbf24" />

          <h2 style={{ color: '#fbbf24' }}>MENUNGGU APPROVAL</h2>
        </>
      )}

      {rejected && (
        <>
          <XCircle size={48} color="#ef4444" />

          <h2 style={{ color: '#ef4444' }}>DITOLAK</h2>
        </>
      )}
    </div>
  );
}

/* ================= FOOTER ================= */

function FooterStatus({ approved, pending, rejected }: any) {
  return (
    <div style={styles.footer}>
      {approved && (
        <>
          <CheckCircle2 color="#34d399" />

          <span>Approval telah disetujui oleh manajemen</span>
        </>
      )}

      {pending && (
        <>
          <Clock color="#fbbf24" />

          <span>Request sedang menunggu approval</span>
        </>
      )}

      {rejected && (
        <>
          <XCircle color="#ef4444" />

          <span>Request telah ditolak</span>
        </>
      )}
    </div>
  );
}

/* ================= INFO COMPONENT ================= */

function Info({ label, value, icon, style }: any) {
  return (
    <div
      style={{
        minWidth: 0,
        ...style,
      }}
    >
      <p style={styles.label}>
        {icon} {label}
      </p>

      <p style={styles.value}>{value}</p>
    </div>
  );
}

/* ================= STYLES ================= */

const styles: any = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'linear-gradient(135deg,#020617 0%,#020617 40%,#0f172a 100%)',
    padding: 10,
    color: 'white',
    fontFamily: 'Inter, system-ui',
  },
  container: {
    width: '100%',
    maxWidth: 720,
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  statusBanner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    gap: 8,
  },
  title: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: 700,
  },
  card: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(16px)',
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.1)',
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontWeight: 600,
    marginBottom: 12,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
    fontSize: 14,
    alignItems: 'start',
  },
  label: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    fontWeight: 500,
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
  },

  badgeGreen: {
    marginLeft: 'auto',
    background: 'rgba(52,211,153,0.15)',
    color: '#34d399',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
  },

  badgeBlue: {
    marginLeft: 'auto',
    background: 'rgba(56,189,248,0.15)',
    color: '#38bdf8',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
  },

  footer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    fontSize: 14,
  },
};
