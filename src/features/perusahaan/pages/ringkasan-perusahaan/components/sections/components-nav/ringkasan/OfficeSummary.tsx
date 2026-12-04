import React from 'react';
import { useGetOneOfficeAddress, useGetOneOffice, useDepartmentCountByOffice } from '@/api/company';
import { useEmployeeCountByOffice } from '@/api/employee';
import { IOffice } from '@/types/company';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Home, Users, User } from 'lucide-react';

interface Props {
  officeId: string;
}

export default function OfficeSummary({ officeId }: Props) {
  const { officeAddress } = useGetOneOfficeAddress(officeId);
  const { departmentCount, departmentLoading } = useDepartmentCountByOffice(officeId);
  const { employeeCount, employeeLoading } = useEmployeeCountByOffice(officeId);

  const { office, officeLoading } = useGetOneOffice(officeId) as {
    office: IOffice | null;
    officeLoading: boolean;
    officeError: boolean;
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
      {/* Big Office Info */}
      <Card className="transition-shadow hover:shadow-lg lg:col-span-2">
        <CardHeader className="flex items-center space-x-3 border-b px-4 py-3">
          <Home className="h-6 w-6 text-blue-500" />
          <h2 className="text-xl font-bold">Office Info</h2>
        </CardHeader>
        <CardContent className="space-y-2 px-4 py-3">
          {officeLoading ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-4 w-full" />)
          ) : (
            <>
              <p className="text-lg">
                <strong>{office?.name || '-'}</strong>
              </p>
              <p>{officeAddress?.street || '-'}</p>
              <p>Email: {office?.email || '-'}</p>
              <p>Phone: {office?.phone_number || '-'}</p>
              <p>
                HR PIC:{' '}
                {office?.hr
                  ? `${office.hr.first_name ?? ''} ${office.hr.last_name ?? ''}`.trim()
                  : 'Belum Ada'}
              </p>
              <p>
                Fiannce PIC:{' '}
                {office?.finance
                  ? `${office.finance.first_name ?? ''} ${office.finance.last_name ?? ''}`.trim()
                  : 'Belum Ada'}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Small Stats Cards */}
      <div className="grid grid-cols-1 gap-4">
        {/* Departments */}
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="flex items-center space-x-2 border-b px-4 py-2">
            <Users className="h-5 w-5 text-green-500" />
            <h3 className="font-semibold">Departments</h3>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 px-4 py-2">
            {departmentLoading ? (
              <>
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/2" />
              </>
            ) : (
              <span className="rounded-full bg-green-100 px-3 py-1">{departmentCount} Dept</span>
            )}
          </CardContent>
        </Card>

        {/* Total Employees */}
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="flex items-center space-x-2 border-b px-4 py-2">
            <User className="h-5 w-5 text-blue-500" />
            <h3 className="font-semibold">Total Employees</h3>
          </CardHeader>
          <CardContent className="px-4 py-2">
            {employeeLoading ? (
              <Skeleton className="h-4 w-1/2" />
            ) : (
              <span className="rounded-full bg-blue-100 px-3 py-1">{employeeCount} Employees</span>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
