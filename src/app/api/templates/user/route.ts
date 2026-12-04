import * as XLSX from 'xlsx';
import { NextResponse } from 'next/server';
import { userExcelTemplate } from '@/components/templates/userTemplate.schema';

export async function GET() {
  /* ================= SHEET 1: USERS ================= */

  // Header (pakai label + *)
  const headers = userExcelTemplate.map((c) => (c.required ? `${c.label}*` : c.label));

  // Example row (UX helper)
  const exampleRow = userExcelTemplate.map((c) => {
    // 1. ENUM → ambil value pertama
    if (c.enum) {
      const firstEnumValue = Object.keys(c.enum)[0];
      return firstEnumValue;
    }

    // 2. NOTE → tampilkan note
    if (c.note) return c.note;

    // 3. Contoh manual untuk field penting
    if (c.key === 'nip') return 'contoh: 12345';
    if (c.key === 'first_name') return 'contoh: Andi';
    if (c.key === 'last_name') return 'contoh: Saputra';

    return '';
  });

  const usersSheet = XLSX.utils.aoa_to_sheet([
    headers,
    exampleRow,
    userExcelTemplate.map(() => ''),
  ]);

  /* ================= SHEET 2: KETERANGAN ================= */

  const notesSheetData: any[] = [['Kolom', 'Nilai', 'Keterangan']];

  userExcelTemplate.forEach((col) => {
    if (col.enum) {
      Object.entries(col.enum).forEach(([value, description]) => {
        notesSheetData.push([col.label, value, description]);
      });
    } else if (col.note) {
      notesSheetData.push([col.label, '-', col.note]);
    }
  });

  const notesSheet = XLSX.utils.aoa_to_sheet(notesSheetData);

  /* ================= WORKBOOK ================= */

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, usersSheet, 'Users');
  XLSX.utils.book_append_sheet(workbook, notesSheet, 'Keterangan');

  const buffer = XLSX.write(workbook, {
    type: 'buffer',
    bookType: 'xlsx',
  });

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename=template-import-user.xlsx',
    },
  });
}
