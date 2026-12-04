import { useState } from 'react';
import { NavigationTabs } from '@/components/navigation/NavigationTab';
import RingkasanPanel from '../sections/components-nav/ringkasan/DepartmentSummary';
import PositionPanel from '../sections/components-nav/position/index';
// dst

export default function DepartmentNav({ departmentId }: { departmentId: string }) {
  const tabs = [
    { key: 'ringkasan', label: 'Ringkasan' },
    { key: 'position', label: 'Position' },
  ];

  const [activeTab, setActiveTab] = useState('ringkasan');

  return (
    <div>
      <NavigationTabs tabs={tabs} onTabChange={setActiveTab} />
      <div className="mt-4">
        {activeTab === 'ringkasan' && <RingkasanPanel departmentId={departmentId} />}
        {activeTab === 'position' && <PositionPanel departmentId={departmentId} />}
        {/* dst */}
      </div>
    </div>
  );
}
