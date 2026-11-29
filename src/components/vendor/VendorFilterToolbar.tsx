import { RotateCcw, Search } from 'lucide-react';
import type { SelectOption } from '../../types';
import { SecondaryButton } from '../common';
import { Input, Select } from '../forms';

export interface VendorFilterConfig {
  key: string;
  label: string;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  colSpanClassName?: string;
}

export interface VendorFilterToolbarProps {
  ariaLabel: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filters: readonly VendorFilterConfig[];
  shownCount: number;
  totalCount: number;
  itemNoun: string;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function VendorFilterToolbar({
  ariaLabel,
  searchLabel,
  searchPlaceholder,
  searchQuery,
  onSearchChange,
  filters,
  shownCount,
  totalCount,
  itemNoun,
  hasActiveFilters,
  onClearFilters,
}: VendorFilterToolbarProps) {
  return (
    <section aria-label={ariaLabel} className="gk-card p-3.5 sm:p-4 space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <Input
            label={searchLabel}
            placeholder={searchPlaceholder}
            value={searchQuery}
            leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        {filters.map((filter) => (
          <div key={filter.key} className={filter.colSpanClassName ?? 'md:col-span-2'}>
            <Select
              label={filter.label}
              options={filter.options}
              value={filter.value}
              onChange={(event) => filter.onChange(event.target.value)}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
        <p className="font-medium text-slate-600">
          Showing <span className="font-semibold text-slate-900">{shownCount}</span> of{' '}
          <span className="font-semibold text-slate-900">{totalCount}</span>{' '}
          {totalCount === 1 ? itemNoun : `${itemNoun}s`}
        </p>

        {hasActiveFilters && (
          <SecondaryButton
            size="sm"
            variant="ghost"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onClearFilters}
          >
            Clear Filters
          </SecondaryButton>
        )}
      </div>
    </section>
  );
}
