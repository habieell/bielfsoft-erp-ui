'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useEditUser } from '@/features/karyawan/pages/pusat-data/hooks/useEditUser';
import PusatDataSkeleton from '@/features/karyawan/pages/pusat-data/components/PusatDataSkeleton';

interface Props {
  DataId: string;
}

export default function EditUserPage({ DataId }: Props) {
  const { section, loading } = useEditUser(DataId);

  if (loading) return <PusatDataSkeleton />;

  return (
    <Suspense fallback={<PusatDataSkeleton />}>
      <motion.div
        key={`pusatdata-${DataId}`}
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
