'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useVehicle } from './hooks/useVehicle';
import VehicleSkeleton from './components/VehicleSkeleton';

export default function VehiclePage() {
  const { section, loading } = useVehicle();

  if (loading) return <VehicleSkeleton />;

  return (
    <Suspense fallback={<VehicleSkeleton />}>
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
