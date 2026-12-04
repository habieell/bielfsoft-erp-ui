import { useState } from 'react';
import { NavigationTabs } from '@/components/navigation/NavigationTab';
import DepartmentPanel from '../sections/components-nav/department';
import OfficeAddressPanel from '../sections/components-nav/office-address';
import OfficeSummary from '../sections/components-nav/ringkasan/OfficeSummary';
// dst

export default function OfficeNav({ officeId }: { officeId: string }) {
  const tabs = [
    { key: 'ringkasan', label: 'Ringkasan' },
    { key: 'alamat_kantor', label: 'Alamat Kantor' },
    { key: 'department', label: 'Department' },
  ];

  const [activeTab, setActiveTab] = useState('ringkasan');

  return (
    <div>
      <NavigationTabs tabs={tabs} onTabChange={setActiveTab} />
      <div className="mt-4">
        {activeTab === 'ringkasan' && <OfficeSummary officeId={officeId} />}
        {activeTab === 'alamat_kantor' && <OfficeAddressPanel officeId={officeId} />}
        {activeTab === 'department' && <DepartmentPanel officeId={officeId} />}
        {/* dst */}
      </div>
    </div>
  );
}
