// src/components/navigation/NavigationTab.tsx

'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  key: string;
  label: string;
}

export function NavigationTabs({
  tabs,
  onTabChange,
}: {
  tabs: TabItem[];
  onTabChange?: (key: string) => void;
}) {
  const [activeTab, setActiveTab] = useState('ringkasan');

  const handleClick = (key: string) => {
    setActiveTab(key);
    onTabChange?.(key);
  };

  return (
    <nav className="mb-4 flex flex-wrap items-center gap-2 border-b pb-2">
      {tabs.map((item) => (
        <button
          key={item.key}
          onClick={() => handleClick(item.key)}
          className={cn(
            'rounded-md px-4 py-2 text-sm font-medium transition',
            activeTab === item.key
              ? 'bg-black text-white shadow'
              : 'text-muted-foreground hover:bg-gray-100'
          )}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
