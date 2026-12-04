'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';

import BookSkeleton from './components/BookSkeleton';
import BookingSection from './components/sections';

export default function MeetingRoomBookView() {
  return (
    <Suspense fallback={<BookSkeleton />}>
      <motion.div
        key="meeting-room-book-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="animate-in fade-in duration-300"
      >
        <BookingSection />
      </motion.div>
    </Suspense>
  );
}
