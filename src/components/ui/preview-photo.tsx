'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Button } from './button';
import { X } from 'lucide-react';

interface PhotoPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  src: string;
  alt?: string;
}

export default function PhotoPreviewModal({
  isOpen,
  onClose,
  src,
  alt = 'Preview',
}: PhotoPreviewModalProps) {
  const [render, setRender] = useState(isOpen);
  const [animateOut, setAnimateOut] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRender(true);
      setAnimateOut(false);
    } else {
      setAnimateOut(true);
      const t = setTimeout(() => {
        setRender(false);
      }, 200);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  if (!render) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-200 ${
        animateOut ? 'bg-black/0 opacity-0' : 'bg-black/70 opacity-100'
      }`}
      onClick={onClose}
    >
      <div
        className={`relative transform transition-transform duration-200 ${
          animateOut ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          onClick={onClose}
          className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black text-white hover:bg-gray-800"
        >
          <X size={16} />
        </Button>

        <div className="relative h-[70vh] w-[90vw] max-w-3xl">
          <Image
            src={src}
            alt={alt}
            fill
            className="rounded-xl object-contain shadow-2xl"
            sizes="90vw"
          />
        </div>
      </div>
    </div>
  );
}
