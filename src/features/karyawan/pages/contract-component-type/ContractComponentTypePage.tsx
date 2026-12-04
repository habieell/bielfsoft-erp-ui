'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useContractComponentType } from './hooks/useContractComponent';
import ContractComponentTypeSkeleton from './components/ContractComponentSkeleton';

export default function ContractComponentTypePage() {
  const { section, loading } = useContractComponentType();

  if (loading) return <ContractComponentTypeSkeleton />;

  return (
    <Suspense fallback={<ContractComponentTypeSkeleton />}>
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
