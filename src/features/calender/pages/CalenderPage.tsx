'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useCalendar } from '../pages/hooks/useCalender';
import CalendarSkeleton from '../pages/components/CalenderSkeleton';

export default function AbsenPage() {
  const { section, loading } = useCalendar();

  if (loading) return <CalendarSkeleton />;

  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <motion.div
        key="calendar-section"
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
