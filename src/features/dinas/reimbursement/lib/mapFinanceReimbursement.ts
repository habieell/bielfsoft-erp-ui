// src/features/dinas/reimbursement/lib/mapFinanceReimbursement.ts
import type { PageMeta, ReimbursementListResponse } from '@/types/reimbursement';

export function mapFinanceReimbursementListResponse(api: any): ReimbursementListResponse {
  const meta: PageMeta | undefined = api?.meta
    ? {
        page: api.meta.page,
        perPage: api.meta.per_page,
        total: api.meta.total,
        totalPages: api.meta.total_pages,
        sort: api.meta.sort ?? null,
        order: api.meta.order ?? null,
      }
    : undefined;

  return {
    data: Array.isArray(api?.data) ? api.data : [],
    meta,
  };
}
