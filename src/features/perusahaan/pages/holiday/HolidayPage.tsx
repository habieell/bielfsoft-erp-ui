'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useHoliday } from './hooks/useHoliday';
import HolidaySkeleton from './components/HolidaySkeleton';

export default function HolidayPage() {
  const { section, loading } = useHoliday();

  if (loading) return <HolidaySkeleton />;

  return (
    <Suspense fallback={<HolidaySkeleton />}>
      <motion.div
        key="holiday-section"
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
