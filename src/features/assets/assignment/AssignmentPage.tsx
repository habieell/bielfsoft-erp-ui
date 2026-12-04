'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAssignment } from './hooks/useAssignment';
import AssignmentSkeleton from './components/AssignmentSkeleton';

export default function AssignmentPage() {
  const { section, loading } = useAssignment();

  if (loading) return <AssignmentSkeleton />;

  return (
    <Suspense fallback={<AssignmentSkeleton />}>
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
