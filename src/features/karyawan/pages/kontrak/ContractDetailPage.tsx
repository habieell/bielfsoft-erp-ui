'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useContractDetail } from './hooks/useContractDetail';
import ContractSkeleton from './components/KontrakSkeleton';

interface Props {
  detailId: string;
}

export default function ContractDetailPage({ detailId }: Props) {
  const { section, loading } = useContractDetail(detailId);

  if (loading) return <ContractSkeleton />;

  return (
    <Suspense fallback={<ContractSkeleton />}>
      <motion.div
        key={`contract-detail-${detailId}`}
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
