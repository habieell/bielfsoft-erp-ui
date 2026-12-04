'use client';

import React from 'react';
import Link from 'next/link';
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { InputSearch } from '@/components/ui/input-search';
import { Checkbox } from '@/components/ui/checkbox';
import { createPortal } from 'react-dom';
import PaginationTable from '@/components/custom/pagination-table';
import { Button } from '@/components/ui/button';
import { LayoutGrid, Table as TableIcon } from 'lucide-react';

/* ================= TYPES ================= */

type ViewMode = 'table' | 'card';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  filterField: string;

  /** ===== EXISTING ===== */
  isFilterRowBasedOnValue?: string;
  isRemovePagination?: boolean;
  isFilterRow?: boolean;
  isAllRowKey?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  rowProps?: (row: any) => React.HTMLAttributes<HTMLTableRowElement>;

  /** ===== VIEW SWITCH ===== */
  enableViewSwitch?: boolean;
  defaultView?: ViewMode;
  renderCard?: (data: TData[]) => React.ReactNode;

  /** ===== ROW SELECTION ===== */
  enableRowSelection?: boolean;
  onSelectionChange?: (rows: TData[]) => void;
}

/* ================= COMPONENT ================= */

export function DataTable<TData, TValue>({
  columns,
  data,
  filterField,

  isFilterRow = false,
  isFilterRowBasedOnValue,
  isRemovePagination = true,
  isAllRowKey,
  viewAllHref,
  viewAllLabel,
  rowProps,

  enableViewSwitch = false,
  defaultView = 'table',
  renderCard,

  enableRowSelection = false,
  onSelectionChange,
}: DataTableProps<TData, TValue>) {
  const [viewMode, setViewMode] = React.useState<ViewMode>(defaultView);

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  /* ================= SELECTION COLUMN ================= */

  const selectionColumn: ColumnDef<TData> = {
    id: 'select',

    header: ({ table }) => (
      <div className="flex justify-center">
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      </div>
    ),

    cell: ({ row }) => (
      <div className="flex justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    ),

    enableSorting: false,
    enableHiding: false,
  };

  const finalColumns = enableRowSelection
    ? [selectionColumn as ColumnDef<TData, TValue>, ...columns]
    : columns;

  /* ================= TABLE ================= */

  const table = useReactTable({
    data,
    columns: finalColumns,

    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,

    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),

    enableRowSelection,

    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  /* ================= SELECTED ROWS ================= */

  React.useEffect(() => {
    if (!onSelectionChange) return;

    const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original);

    onSelectionChange(selectedRows);
  }, [rowSelection, table, onSelectionChange]);

  /* ================= FILTER ================= */

  const TableData = isFilterRow
    ? table
        .getRowModel()
        .rows.filter((rowItems: any) =>
          isFilterRowBasedOnValue === isAllRowKey
            ? rowItems
            : rowItems.original?.status === isFilterRowBasedOnValue
        )
    : table.getRowModel().rows;

  /* ================= SEARCH PORTAL ================= */

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const portalTarget =
    typeof window !== 'undefined' ? document.getElementById('search-table') : null;

  /* ================= UI ================= */

  return (
    <div className="space-y-3">
      {/* VIEW SWITCH */}
      {enableViewSwitch && renderCard && (
        <div className="flex justify-end">
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
            <Button
              size="small"
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              className={
                viewMode === 'table'
                  ? 'rounded-lg bg-white text-slate-900 shadow-2xs ring-0 hover:bg-white'
                  : 'rounded-lg text-slate-500'
              }
              onClick={() => setViewMode('table')}
            >
              <TableIcon className="h-3.5 w-3.5" />
            </Button>

            <Button
              size="small"
              variant={viewMode === 'card' ? 'default' : 'ghost'}
              className={
                viewMode === 'card'
                  ? 'rounded-lg bg-white text-slate-900 shadow-2xs ring-0 hover:bg-white'
                  : 'rounded-lg text-slate-500'
              }
              onClick={() => setViewMode('card')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* TABLE */}
      {viewMode === 'table' && (
        <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          {mounted && portalTarget
            ? createPortal(
                <InputSearch
                  placeholder={`Cari ${filterField || 'data'}...`}
                  value={(table.getColumn(filterField)?.getFilterValue() as string) ?? ''}
                  onChange={(e) => table.getColumn(filterField)?.setFilterValue(e.target.value)}
                />,
                portalTarget
              )
            : null}

          <div className="min-w-180">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="select-none last:w-0"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {header.isPlaceholder ? null : (
                          <div className="flex cursor-pointer items-center gap-1">
                            {flexRender(header.column.columnDef.header, header.getContext())}

                            {header.column.getCanSort() && (
                              <span className="ml-1 text-[10px] text-slate-400">
                                {{
                                  asc: '↑',
                                  desc: '↓',
                                }[header.column.getIsSorted() as string] ?? '↕'}
                              </span>
                            )}
                          </div>
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>

              <TableBody>
                {TableData.length ? (
                  TableData.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      {...(rowProps ? rowProps(row) : {})}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={finalColumns.length}
                      className="h-28 text-center text-sm font-medium text-slate-400"
                    >
                      Belum ada data yang sesuai dengan filter saat ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* CARD VIEW */}
      {viewMode === 'card' && renderCard && <div className="mt-2">{renderCard(data)}</div>}

      {/* FOOTER */}
      {isRemovePagination ? (
        viewAllHref ? (
          <div className="flex justify-end border-t border-slate-100 px-4 py-3">
            <Link
              href={viewAllHref}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              {viewAllLabel ?? 'Lihat semua →'}
            </Link>
          </div>
        ) : null
      ) : (
        <PaginationTable table={table} data={data} />
      )}
    </div>
  );
}
