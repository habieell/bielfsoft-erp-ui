'use client';

import * as XLSX from 'xlsx';

import {
  userExcelTemplate,
  TAX_STATUS_LABEL,
  ADDRESS_TYPE_LABEL,
} from '@/components/templates/userTemplate.schema';

import type {
  ICreateUserForm,
  ICreateStatus,
  ICreateContact,
  ICreateAddress,
} from '@/types/employee';

import { createUserByExcel } from '@/api/employee';

/* ================= HELPERS ================= */

// function generateRandomPassword(length = 6) {
//   const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
//   return Array.from({ length }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join(
//     ''
//   );
// }

function generateUniqueEmail(firstName: string, usedEmails: Set<string>) {
  const base = firstName.toLowerCase().replace(/\s+/g, '');

  let email = `${base}@example.invalid`;
  let counter = 1;

  while (usedEmails.has(email)) {
    email = `${base}${counter}@example.invalid`;
    counter++;
  }

  usedEmails.add(email);
  return email;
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

/* ================= PAYLOAD MAPPERS ================= */

function mapToCreateUserPayload(
  row: Record<string, any>,
  usedEmails: Set<string>
): ICreateUserForm {
  return {
    email: generateUniqueEmail(row.first_name, usedEmails),
    password: crypto.randomUUID(),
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

function mapToCreateStatusPayload(row: Record<string, any>): ICreateStatus {
  return {
    marital_status: validateEnum(row.marital_status, {
      SINGLE: '',
      MARRIED: '',
    }),
    tax_status: row.tax_status ? validateEnum(row.tax_status, TAX_STATUS_LABEL) : null,
  };
}

function mapToCreateContactPayload(row: Record<string, any>): ICreateContact {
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

function mapToCreateAddressPayload(row: Record<string, any>): ICreateAddress {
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
    postal_code: row.postal_code ? String(row.postal_code) : null,
  };
}

/* ================= CLIENT HANDLER ================= */

export async function importUserFromExcel(file: File) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  const rawRows = XLSX.utils.sheet_to_json(sheet) as Record<string, any>[];

  const mappedRows = rawRows
    .map((row) => mapRowToSchema(row, userExcelTemplate))
    .filter((row) => !isExampleRow(row));

  const results: {
    row: number;
    nip: string;
    status: 'SUCCESS' | 'FAILED';
    user_id?: string;
    error?: string;
  }[] = [];

  const usedEmails = new Set<string>();
  for (let i = 0; i < mappedRows.length; i++) {
    const row = mappedRows[i];

    try {
      const res = await createUserByExcel({
        user: mapToCreateUserPayload(row, usedEmails),
        status: mapToCreateStatusPayload(row),
        contact: mapToCreateContactPayload(row),
        address: mapToCreateAddressPayload(row),
      });

      results.push({
        row: i + 1,
        nip: row.nip,
        user_id: res.user_id,
        status: 'SUCCESS',
      });
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Format data tidak valid';

      results.push({
        row: i + 1,
        nip: row.nip,
        status: 'FAILED',
        error: errorMessage,
      });
    }
  }

  return results;
}
