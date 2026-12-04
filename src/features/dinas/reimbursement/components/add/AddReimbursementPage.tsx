// ui-hris/src/features/dinas/reimbursement/components/add/AddReimbursementPage.tsx

'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';

import AddReimbursementForm from './AddReimbursementForm';
import AddReimbursementSkeleton from './AddReimbursementSkeleton';
import AddReimbursementTripSection from './AddReimbursementTripSection';

export default function AddReimbursementPage() {
  const sp = useSearchParams();

  const tripId = useMemo(() => {
    const v = sp.get('tripId') || sp.get('trip_id') || '';
    const s = String(v).trim();
    return s && s !== 'undefined' && s !== 'null' ? s : '';
  }, [sp]);

  const loading = false;
  if (loading) return <AddReimbursementSkeleton />;

  return (
    <div className="space-y-4">
      <AddReimbursementTripSection tripId={tripId || undefined} />
      <AddReimbursementForm tripId={tripId || undefined} />
    </div>
  );
}
