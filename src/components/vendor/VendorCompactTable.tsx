import type { ReactNode } from 'react';
import { cn } from '../../utils';

export interface VendorCompactColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
}

export interface VendorCompactTableProps<T> {
  columns: readonly VendorCompactColumn<T>[];
  data: readonly T[];
  keyExtractor: (row: T) => string;
  className?: string;
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function VendorCompactTable<T>({
  columns,
  data,
  keyExtractor,
  className,
}: VendorCompactTableProps<T>) {
  return (
    <div className={cn('gk-card overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50/90">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600',
                    ALIGN_CLASSES[column.align ?? 'left'],
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row) => (
              <tr
                key={keyExtractor(row)}
                className="transition-colors hover:bg-slate-50/70"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      'whitespace-nowrap px-4 py-3.5 text-sm text-slate-700 align-middle',
                      ALIGN_CLASSES[column.align ?? 'left'],
                      column.cellClassName,
                    )}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
