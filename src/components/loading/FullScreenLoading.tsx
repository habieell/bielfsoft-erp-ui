'use client';

import React from 'react';
import { createPortal } from 'react-dom';

interface FullScreenLoadingProps {
  show: boolean;
  text?: string;
}

export default function FullScreenLoading({ show, text = 'Loading...' }: FullScreenLoadingProps) {
  if (!show) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 rounded-xl bg-white px-8 py-6 shadow-lg">
        {/* Spinner */}
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
        <p className="text-sm font-medium text-gray-700">{text}</p>
      </div>
    </div>,
    document.body
  );
}
