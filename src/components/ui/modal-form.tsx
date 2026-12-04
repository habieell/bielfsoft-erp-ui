'use client';

import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

interface ModalFormProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit?: () => void;
  children?: ReactNode;
}

export default function ModalForm({ open, title, onClose, onSubmit, children }: ModalFormProps) {
  const isFormMode = typeof onSubmit === 'function';

  if (typeof window === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[50] flex items-center justify-center"
          aria-modal="true"
          role="dialog"
        >
          {/* Backdrop (NO motion → lebih ringan) */}
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />

          {/* Modal */}
          <motion.div
            className="relative z-50 w-full max-w-md rounded-3xl bg-white shadow-lg"
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{
              duration: 0.2,
              ease: 'easeOut',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-lg font-semibold">{title}</h2>

              <button
                onClick={onClose}
                className="text-xl font-bold text-gray-500 hover:text-gray-900"
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            {/* Body */}
            <div className="px-4 py-4">{children}</div>

            {/* Footer */}
            {isFormMode && (
              <div className="flex justify-end gap-3 border-t px-4 py-3">
                <Button variant="outline-general" onClick={onClose}>
                  Batal
                </Button>

                <Button variant="black" onClick={onSubmit}>
                  Simpan
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
