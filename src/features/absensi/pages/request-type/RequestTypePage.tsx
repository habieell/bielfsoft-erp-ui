'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useRequestType } from './hooks/useRequestType';
import RequestTypeSkeleton from './components/RequestTypeSkeleton';

export default function RingkasanPerusahaanPage() {
  const { section, loading } = useRequestType();

  if (loading) return <RequestTypeSkeleton />;

  return (
    <Suspense fallback={<RequestTypeSkeleton />}>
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
