'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAttendanceCorrection } from './hooks/useAttendanceCorrection';
import AttendanceCorrectionSkeleton from './components/AttendanceCorrectionSkeleton';

export default function AttendanceCorrectionView() {
  const { section, loading } = useAttendanceCorrection();

  if (loading) return <AttendanceCorrectionSkeleton />;

  return (
    <Suspense fallback={<AttendanceCorrectionSkeleton />}>
      <motion.div
        key="request-type-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="animate-in fade-in duration-300"
      >
        {section}
      </motion.div>
    </Suspense>
  );
}
