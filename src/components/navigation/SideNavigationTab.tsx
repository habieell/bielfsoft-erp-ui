import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  key: string;
  label: string;
}

export function SideNavigationTabs({
  tabs,
  defaultKey,
  onTabChange,
}: {
  tabs: TabItem[];
  defaultKey?: string;
  onTabChange?: (key: string) => void;
}) {
  const [activeTab, setActiveTab] = useState(defaultKey || tabs[0]?.key);

  const handleClick = (key: string) => {
    setActiveTab(key);
    onTabChange?.(key);
  };

  return (
    <nav className="flex w-[220px] shrink-0 flex-col gap-1 border-r pr-3">
      {tabs.map((item) => (
        <button
          key={item.key}
          onClick={() => handleClick(item.key)}
          className={cn(
            'w-full rounded-md px-3 py-2 text-left text-sm font-medium transition',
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
