'use client';

import * as XLSX from 'xlsx';
import { AccessInformation } from '@/components/templates/userTemplate.schema';

export function downloadUsersExcel(users: any[]) {
  if (!Array.isArray(users) || users.length === 0) {
    alert('Data user kosong');
    return;
  }

  const rows = users.map((u: any) => ({
    full_name: `${u.first_name} ${u.last_name}`,
    email: u.auth?.email ?? '',
    password: '',
  }));

  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: AccessInformation.map((s) => s.key),
  });

  // ganti header ke label
  AccessInformation.forEach((s, i) => {
    const cell = XLSX.utils.encode_col(i) + '1';
    if (sheet[cell]) sheet[cell].v = s.label;
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Users');

  XLSX.writeFile(wb, 'users.xlsx');
}
