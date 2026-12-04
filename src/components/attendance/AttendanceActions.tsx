'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

type Props = {
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
  onCheckIn: () => Promise<void>;
  onCheckOut: () => Promise<void>;
  size?: 'lg' | 'sm'; // lg untuk Dashboard, sm untuk halaman riwayat
};

export default function AttendanceActions({
  hasCheckedIn,
  hasCheckedOut,
  onCheckIn,
  onCheckOut,
  size = 'lg',
}: Props) {
  const [loading, setLoading] = useState<'in' | 'out' | null>(null);
  const base = size === 'lg' ? 'h-11' : 'h-9';

  if (hasCheckedIn && hasCheckedOut) {
    return (
      <Button className={base} variant="default" disabled>
        Sudah lengkap
      </Button>
    );
  }

  return !hasCheckedIn ? (
    <Button
      className={base}
      onClick={async () => {
        setLoading('in');
        try {
          await onCheckIn();
        } finally {
          setLoading(null);
        }
      }}
      disabled={!!loading}
    >
      {loading === 'in' ? 'Memproses...' : 'Check-In'}
    </Button>
  ) : (
    <Button
      className={base}
      variant="outline"
      onClick={async () => {
        setLoading('out');
        try {
          await onCheckOut();
        } finally {
          setLoading(null);
        }
      }}
      disabled={!!loading}
    >
      {loading === 'out' ? 'Memproses...' : 'Check-Out'}
    </Button>
  );
}
