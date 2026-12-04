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
    <div>
      {/* VIEW SWITCH */}
      {enableViewSwitch && renderCard && (
        <div className="mb-2 flex justify-end gap-1">
          <Button
            size="small"
            variant={viewMode === 'table' ? 'black' : 'ghost'}
            onClick={() => setViewMode('table')}
          >
            <TableIcon className="h-4 w-4" />
          </Button>

          <Button
            size="small"
            variant={viewMode === 'card' ? 'black' : 'ghost'}
            onClick={() => setViewMode('card')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* TABLE */}
      {viewMode === 'table' && (
        <div className="w-full overflow-x-auto rounded-b-lg bg-white shadow-sm">
          {mounted && portalTarget
            ? createPortal(
                <InputSearch
                  placeholder={`Search ${filterField || ''}`}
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
                              <span className="ml-1 text-xs">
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
                      className="h-24 text-center text-lg font-semibold"
                    >
                      No results.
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
          <div className="flex justify-end border-t px-4 py-3">
            <Link href={viewAllHref} className="text-sm font-medium text-black hover:underline">
              {viewAllLabel ?? 'View all'}
            </Link>
          </div>
        ) : null
      ) : (
        <PaginationTable table={table} data={data} />
      )}
    </div>
  );
}
