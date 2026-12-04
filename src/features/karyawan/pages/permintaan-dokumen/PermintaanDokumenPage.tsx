'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { usePermintaanDokumen } from '@/features/karyawan/pages/permintaan-dokumen/hooks/usePermintaanDokumen';
import PermintaanDokumenSkeleton from '@/features/karyawan/pages/permintaan-dokumen/components/PermintaanDokumenSkeleton';

export default function PermintaanDokumenPage() {
  const { section, loading } = usePermintaanDokumen();

  if (loading) return <PermintaanDokumenSkeleton />;

  return (
    <Suspense fallback={<PermintaanDokumenSkeleton />}>
      <motion.div
        key="pusat-data-section"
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
