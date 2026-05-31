import React, { useState, useMemo } from 'react';
import { cn } from '../../utils/cn';
import { EmptyState } from './EmptyState';

export interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => React.ReactNode;
  className?: string;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  keyExtractor: (item: T) => string | number;
  className?: string;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  onRowClick?: (item: T) => void;
}

type SortDir = 'asc' | 'desc';

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  className,
  emptyStateTitle = 'No data available',
  emptyStateDescription = 'There are no records to display at this time.',
  onRowClick,
}: DataTableProps<T>) {
  const [sortCol, setSortCol] = useState<keyof T | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleHeaderClick = (col: ColumnDef<T>) => {
    if (!col.sortable || !col.accessorKey) return;
    if (sortCol === col.accessorKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col.accessorKey);
      setSortDir('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortCol) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortCol];
      const bVal = b[sortCol];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortCol, sortDir]);

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={emptyStateTitle}
        description={emptyStateDescription}
        icon="bi-inbox"
      />
    );
  }

  return (
    <div className={cn("table-responsive", className)}>
      <table className="table table-hover align-middle mb-0 border-top">
        <thead className="table-light">
          <tr>
            {columns.map((col, index) => {
              const isActive = col.accessorKey != null && sortCol === col.accessorKey;
              return (
                <th
                  key={index}
                  className={cn(
                    "text-uppercase text-muted fw-semibold small border-bottom-0 py-3",
                    index === 0 && "ps-4",
                    index === columns.length - 1 && "pe-4",
                    col.className,
                    col.sortable && col.accessorKey ? "user-select-none" : ""
                  )}
                  onClick={() => handleHeaderClick(col)}
                  style={col.sortable && col.accessorKey ? { cursor: 'pointer' } : undefined}
                >
                  {col.header}
                  {col.sortable && col.accessorKey && (
                    <span className="ms-1" style={{ opacity: isActive ? 1 : 0.35 }}>
                      {isActive ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="border-top-0">
          {sortedData.map((item) => (
            <tr
              key={keyExtractor(item)}
              onClick={() => onRowClick?.(item)}
              className={onRowClick ? "cursor-pointer" : ""}
              style={onRowClick ? { cursor: 'pointer' } : undefined}
            >
              {columns.map((col, index) => (
                <td
                  key={index}
                  className={cn(
                    "py-3",
                    index === 0 && "ps-4",
                    index === columns.length - 1 && "pe-4",
                    col.className
                  )}
                >
                  {col.cell ? col.cell(item) : col.accessorKey ? (item[col.accessorKey] as React.ReactNode) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
