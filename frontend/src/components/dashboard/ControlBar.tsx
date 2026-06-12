import React, { useMemo } from 'react';
import type { PerformanceRecord } from '../../types';
import type { FilterState } from '../../hooks/useDashboardMetrics';
import { MultiSelectDropdown } from './MultiSelectDropdown';

interface ControlBarProps {
  data: PerformanceRecord[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  lastUpdated?: Date | null;
  userRole?: 'internal' | 'external';
}

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function ControlBar({ data, filters, setFilters, lastUpdated, userRole }: ControlBarProps) {
  const uniqueYears = useMemo(() => Array.from(new Set(data.map(d => d.Year).filter(Boolean))).sort((a, b) => b - a), [data]);
  const uniqueMonths = useMemo(() => Array.from(new Set(data.map(d => d.Month).filter(Boolean))).sort((a,b)=>a-b), [data]);
  const uniqueStates = useMemo(() => Array.from(new Set(data.map(d => d.State).filter(Boolean))).sort(), [data]);
  const uniqueReps = useMemo(() => Array.from(new Set(data.map(d => d.REP_1).filter(Boolean))).sort(), [data]);
  const uniqueSalespersons = useMemo(() => Array.from(new Set(data.map(d => (d as any).Salesperson).filter(Boolean))).sort(), [data]);
  const uniqueCities = useMemo(() => Array.from(new Set(data.map(d => d.City).filter(Boolean))).sort(), [data]);
  const uniqueCustomers = useMemo(() => {
    const custNumToName: Record<string, string> = {};
    data.forEach(d => {
      const num = d.Customer_Number || 'Unknown';
      if (!custNumToName[num] && d.Customer_Name) {
        custNumToName[num] = d.Customer_Name;
      }
    });
    return Array.from(new Set(data.map(d => {
      if (!d.Customer_Name && !d.Customer_Number) return null;
      const num = d.Customer_Number || 'Unknown';
      const name = custNumToName[num] || d.Customer_Name || 'Unknown Customer';
      return `${name} (#${num})`;
    }).filter(Boolean) as string[])).sort();
  }, [data]);

  const handleFilterChange = (filterName: keyof Omit<FilterState, 'year'>, value: any) => {
    const newFilters = { ...filters, [filterName]: value };
    // VALIDATION GATE: Log selected filters
    console.log('Filters updated:', newFilters);
    setFilters(newFilters);
  };

  const hasFilters = Object.entries(filters).some(([key, val]) => {
    if (key === 'rep' || key === 'salesperson') return false; // Don't count the rep/salesperson filters for reset button
    if (Array.isArray(val)) {
      return val.length > 0;
    }
    return val !== undefined && val !== null && val !== 'ALL';
  });

  return (
    <div className="sticky top-0 z-20 bg-gray-50/80 backdrop-blur-sm shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {userRole === 'internal' && (
              <>
                <select
                  className="flex items-center justify-between min-w-[150px] px-4 py-2 text-sm font-medium text-left text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mh-green cursor-pointer"
                  value={filters.salesperson || 'ALL'}
                  onChange={(e) => handleFilterChange('salesperson', e.target.value === 'ALL' ? undefined : e.target.value)}
                >
                  <option value="ALL">All Ship-To Rep 1</option>
                  {uniqueSalespersons.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select
                  className="flex items-center justify-between min-w-[150px] px-4 py-2 text-sm font-medium text-left text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mh-green cursor-pointer"
                  value={filters.rep || 'ALL'}
                  onChange={(e) => handleFilterChange('rep' as any, e.target.value === 'ALL' ? undefined : e.target.value)}
                >
                  <option value="ALL">All Ship-To Rep 2</option>
                  {uniqueReps.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </>
            )}
            <select
              className="flex items-center justify-between min-w-[120px] px-4 py-2 text-sm font-medium text-left text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mh-green cursor-pointer"
              value={filters.year || (uniqueYears.length > 0 ? uniqueYears[0] : new Date().getFullYear())}
              onChange={(e) => handleFilterChange('year' as any, Number(e.target.value))}
            >
              {uniqueYears.map(y => <option key={y} value={y}>Year: {y}</option>)}
            </select>

            <select
              className="flex items-center justify-between min-w-[150px] px-4 py-2 text-sm font-medium text-left text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mh-green cursor-pointer"
              value={filters.salesType || 'Invoiced'}
              onChange={(e) => handleFilterChange('salesType', e.target.value as 'Invoiced' | 'Booked')}
            >
              <option value="Invoiced">Sales: Invoiced</option>
              <option value="Booked">Sales: Booked</option>
            </select>
            
            <MultiSelectDropdown 
              label="Months" 
              options={uniqueMonths} 
              selected={filters.months || []} 
              onChange={selected => handleFilterChange('months', selected)} 
              getLabel={opt => monthNames[opt - 1] || String(opt)} 
            />
            <MultiSelectDropdown label="States" options={uniqueStates} selected={filters.states || []} onChange={selected => handleFilterChange('states', selected)} />
            <MultiSelectDropdown label="Cities" options={uniqueCities} selected={filters.cities || []} onChange={selected => handleFilterChange('cities', selected)} />
            <MultiSelectDropdown label="Customers" options={uniqueCustomers} selected={filters.customers || []} onChange={selected => handleFilterChange('customers', selected)} />
            
            {hasFilters && (
              <button
                onClick={() => setFilters(prev => ({ rep: prev.rep, salesperson: prev.salesperson }))} // Keep rep/salesperson filters on reset
                className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mh-green cursor-pointer transition-colors shadow-sm"
              >
                Reset All
              </button>
            )}
          </div>
          
          {lastUpdated && (
            <div className="text-xs text-gray-500 bg-white px-3 py-1.5 rounded-md border border-gray-200 shadow-sm whitespace-nowrap self-start md:self-auto">
              Last updated: {lastUpdated.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}