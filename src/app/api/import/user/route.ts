import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

import {
  ADDRESS_TYPE_LABEL,
  TAX_STATUS_LABEL,
  userExcelTemplate,
} from '@/components/templates/userTemplate.schema';

import type { ICreateUserForm } from '@/types/employee';

import axios, { endpoints } from '@/utils/axios';

/* ================= HELPERS ================= */

export const runtime = 'nodejs';

function generateRandomPassword(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return Array.from({ length }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join(
    ''
  );
}

function generateEmail(firstName: string) {
  return `${firstName.toLowerCase().replace(/\s+/g, '')}@example.invalid`;
}

function isExampleRow(row: Record<string, any>) {
  return typeof row.nip === 'string' && row.nip.startsWith('contoh');
}

function validateEnum(value: any, enumObj?: Record<string, string>) {
  if (!enumObj || !value) return value;
  if (!Object.keys(enumObj).includes(value)) {
    throw new Error(`Nilai enum tidak valid: ${value}`);
  }
  return value;
}

function mapRowToSchema(rawRow: Record<string, any>, schema: typeof userExcelTemplate) {
  const mapped: Record<string, any> = {};
  schema.forEach((col) => {
    const header = col.required ? `${col.label}*` : col.label;
    mapped[col.key] = rawRow[header] ?? null;
  });
  return mapped;
}

function normalizeExcelDate(value: any): string | null {
  if (!value) return null;

  if (typeof value === 'number') {
    const date = new Date(Math.round((value - 25569) * 86400 * 1000));
    return date.toISOString().split('T')[0];
  }

  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (match) {
      const [, dd, mm, yyyy] = match;
      return `${yyyy}-${mm}-${dd}`;
    }

    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }

  return null;
}

async function createUserByExcel(payload: {
  user: ICreateUserForm;
  status?: Record<string, any>;
  contact?: Record<string, any>;
  address?: Record<string, any>;
}) {
  const userRes = await axios.post(endpoints.user.users, payload.user);
  const userId = userRes?.data?.data?.id ?? userRes?.data?.id;

  if (!userId) {
    throw new Error('User ID tidak ditemukan dari response create user');
  }

  if (payload.contact) {
    await axios.post(endpoints.user.contacts, {
      ...payload.contact,
      user_id: userId,
    });
  }

  if (payload.address) {
    await axios.post(endpoints.user.adresses, {
      ...payload.address,
      user_id: userId,
    });
  }

  return {
    success: true,
    user_id: userId,
    user: userRes.data,
  };
}

/* ================= PAYLOAD MAPPERS ================= */

function mapToCreateUserPayload(row: Record<string, any>): ICreateUserForm {
  return {
    email: generateEmail(row.first_name),
    password: generateRandomPassword(),
    role: 'EMPLOYEE',

    nip: row.nip,
    first_name: row.first_name,
    last_name: row.last_name,
    nickname: row.nickname || null,

    gender: validateEnum(row.gender, { M: '', F: '' }),
    birth_place: row.birth_place,
    birth_date: normalizeExcelDate(row.birth_date),

    blood_type: validateEnum(row.blood_type, {
      A: '',
      B: '',
      AB: '',
      O: '',
    }),

    height: row.height || null,
    weight: row.weight || null,
    photo_url: null,
  };
}

function mapToCreateStatusPayload(row: Record<string, any>) {
  return {
    marital_status: validateEnum(row.marital_status, {
      SINGLE: '',
      MARRIED: '',
    }),
    tax_status: row.tax_status ? validateEnum(row.tax_status, TAX_STATUS_LABEL) : null,
  };
}

function mapToCreateContactPayload(row: Record<string, any>) {
  return {
    primary_mail: row.primary_mail,
    secondary_mail: row.secondary_mail || null,
    primary_phone: row.primary_phone || null,
    secondary_phone: row.secondary_phone || null,
    home_phone: row.home_phone || null,
    emergency_contact_1: row.emergency_contact_1 || null,
    emergency_contact_2: row.emergency_contact_2 || null,
    emergency_contact_3: row.emergency_contact_3 || null,
  };
}

function mapToCreateAddressPayload(row: Record<string, any>) {
  return {
    address_type: row.address_type ? validateEnum(row.address_type, ADDRESS_TYPE_LABEL) : null,
    street: row.street || null,
    rt: row.rt || null,
    rw: row.rw || null,
    village: row.village || null,
    sub_district: row.sub_district || null,
    city: row.city,
    province: row.province,
    country: row.country,
    postal_code: row.postal_code,
  };
}

/* ================= API ================= */

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get('file') as File;

  if (!file) {
    return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  // 1️⃣ RAW rows
  const rawRows = XLSX.utils.sheet_to_json(sheet) as Record<string, any>[];

  // 2️⃣ MAP label → key
  const mappedRows = rawRows.map((row) => mapRowToSchema(row, userExcelTemplate));

  // 3️⃣ SKIP contoh row
  const validRows = mappedRows.filter((row) => !isExampleRow(row));

  const results: any[] = [];
  let successCount = 0;
  let failedCount = 0;

  // 4️⃣ PROCESS PER ROW
  for (let i = 0; i < validRows.length; i++) {
    const row = validRows[i];

    try {
      const res = await createUserByExcel({
        user: mapToCreateUserPayload(row),
        status: mapToCreateStatusPayload(row),
        contact: mapToCreateContactPayload(row),
        address: mapToCreateAddressPayload(row),
      });

      successCount++;
      results.push({
        row: i + 1,
        nip: row.nip,
        user_id: res.user_id,
        status: 'SUCCESS',
      });
    } catch (err: any) {
      failedCount++;
      results.push({
        row: i + 1,
        nip: row.nip,
        status: 'FAILED',
        error: err.message || 'Unknown error',
      });
    }
  }

  return NextResponse.json({
    success: failedCount === 0,
    totalRows: validRows.length,
    successCount,
    failedCount,
    results,
  });
}
