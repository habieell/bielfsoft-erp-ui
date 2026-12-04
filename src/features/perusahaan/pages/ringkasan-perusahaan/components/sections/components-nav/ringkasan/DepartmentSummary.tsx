'use client';

import React from 'react';
import { usePositionCountByDepartment } from '@/api/company';
import { useGetAllUsersPrimary } from '@/api/employee';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Home, Users, User } from 'lucide-react';

interface Props {
  departmentId: string;
}

export default function DepartmentSummary({ departmentId }: Props) {
  const { positionCount, positionLoading } = usePositionCountByDepartment(departmentId);

  const { users: employees = [], usersLoading } = useGetAllUsersPrimary({
    page: 1,
    perPage: 50,
  }) ?? { users: [], usersLoading: false, usersError: false };

  // ================= FILTER KARYAWAN SESUAI RULE =================
  const departmentEmployees = employees.filter((emp: any) => {
    const isSameDepartment = emp?.position?.department_id === departmentId;
    const isNotStaff = emp?.position?.position_level?.name !== 'STAFF';
    return isSameDepartment && isNotStaff;
  });

  return (
    <>
      {/* ================= SUMMARY ================= */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Big Office Info */}
        <Card className="transition-shadow hover:shadow-lg lg:col-span-2">
          <CardHeader className="flex items-center space-x-3 border-b px-4 py-3">
            <Home className="h-6 w-6 text-blue-500" />
            <h2 className="text-xl font-bold">Department Info</h2>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 px-4 py-3 text-sm">
            {/* TETAP SESUAI STRUKTUR ASLI */}
            Ringkasan struktur karyawan & jabatan dalam departemen ini.
          </CardContent>
        </Card>

        {/* Small Stats Cards */}
        <div className="grid grid-cols-1 gap-4">
          {/* Total Posisi */}
          <Card className="transition-shadow hover:shadow-md">
            <CardHeader className="flex items-center space-x-2 border-b px-4 py-2">
              <Users className="h-5 w-5 text-green-500" />
              <h3 className="font-semibold">Total Posisi</h3>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2 px-4 py-2">
              {positionLoading ? (
                <span className="text-muted-foreground text-sm">Loading...</span>
              ) : (
                <span className="rounded-full bg-green-100 px-3 py-1 text-sm">
                  {positionCount ?? 0} Posisi
                </span>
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
              {usersLoading ? (
                <span className="text-muted-foreground text-sm">Loading...</span>
              ) : (
                <span className="rounded-full bg-blue-100 px-3 py-1 text-sm">
                  {departmentEmployees.length} Employees
                </span>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ================= LIST KARYAWAN ================= */}
      <div className="mt-8 space-y-4">
        <h4 className="text-base font-semibold">Daftar Karyawan ({departmentEmployees.length})</h4>

        {departmentEmployees.length === 0 ? (
          <div className="text-muted-foreground rounded border border-dashed p-6 text-center text-sm">
            Tidak ada karyawan di departemen ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {departmentEmployees.map((emp: any) => (
              <div
                key={emp.id}
                className="rounded-lg border p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="text-sm font-semibold">{emp.full_name || emp.name || '—'}</div>

                <div className="text-muted-foreground mt-1 text-xs">
                  {emp.position?.name || 'Tanpa Jabatan'}
                </div>

                {emp.email && <div className="mt-1 text-xs text-slate-500">{emp.email}</div>}

                <div className="mt-3">
                  <Button size="small" variant="outline">
                    Lihat Profil
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
