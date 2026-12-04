'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface MobileNavItem {
  key: string;
  label: string;
  content: React.ReactNode;
}

export function MobileNavigationAccordion({ items }: { items: MobileNavItem[] }) {
  const [openKey, setOpenKey] = useState<string | null>('about');

  const toggle = (key: string) => {
    setOpenKey(openKey === key ? null : key);
  };

  return (
    <div className="space-y-3 px-2 lg:hidden">
      {items.map((item) => {
        const isOpen = openKey === item.key;

        return (
          <div
            key={item.key}
            className={cn(
              'overflow-hidden rounded-xl transition-all duration-500 ease-in-out',
              isOpen
                ? 'bg-white shadow-lg ring-1 ring-black/5'
                : 'border border-gray-200 bg-white shadow-sm'
            )}
          >
            {/* Header */}
            <button
              onClick={() => toggle(item.key)}
              className={cn(
                'flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold transition-all',
                isOpen
                  ? 'bg-gradient-to-r from-gray-50 to-white text-gray-900'
                  : 'bg-white text-gray-800 hover:bg-gray-50'
              )}
            >
              <span className="tracking-wide">{item.label}</span>

              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-300',
                  isOpen ? 'rotate-180 text-gray-600' : 'text-gray-400'
                )}
              />
            </button>

            {/* Content */}
            <div
              className={cn(
                'grid transition-all duration-500 ease-in-out',
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              )}
            >
              <div className="overflow-hidden px-3 pb-3">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
