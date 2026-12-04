import { useState } from 'react';
import { NavigationTabs } from '@/components/navigation/NavigationTab';
import RingkasanPanel from '../sections/components-nav/ringkasan/CompanySummary';
import OfficePanel from '../sections/components-nav/office';
// dst

export default function CompanyNav({ companyId }: { companyId: string }) {
  const tabs = [
    { key: 'ringkasan', label: 'Ringkasan' },
    { key: 'office', label: 'Office' },
  ];

  const [activeTab, setActiveTab] = useState('ringkasan');

  return (
    <div>
      <NavigationTabs tabs={tabs} onTabChange={setActiveTab} />
      <div className="mt-4">
        {activeTab === 'ringkasan' && <RingkasanPanel companyId={companyId} />}
        {activeTab === 'office' && <OfficePanel companyId={companyId} />}
        {/* dst */}
      </div>
    </div>
  );
}
