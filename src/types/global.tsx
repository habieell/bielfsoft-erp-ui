export type GlobalSortOrder = 'ASC' | 'DESC' | 'asc' | 'desc';

export type GlobalSort =
  | 'date'
  | 'status'
  | 'correction_date'
  | 'created_at'
  | 'updated_at'
  | 'start_date'
  | 'end_date';

export type GlobalPageMeta = {
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  sort: string | null;
  order: GlobalSortOrder | null;
};
