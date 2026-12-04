'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import RoomSection from './components/sections';
import RoomSkeleton from './components/RoomSkeleton';

export default function MeetingRoomView() {
  return (
    <Suspense fallback={<RoomSkeleton />}>
      <motion.div
        key="meeting-room-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="animate-in fade-in duration-300"
      >
        <RoomSection />
      </motion.div>
    </Suspense>
  );
}
