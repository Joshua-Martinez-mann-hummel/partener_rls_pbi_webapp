import { useState } from 'react';
import { ComparisonBarChart } from './ComparisonBarChart';

interface CustomerTrendChartProps {
  salesType: 'Invoiced' | 'Booked';
  data: { name: string; cy: number; py: number; cm: number; pm: number }[];
}

export function CustomerTrendChart({ salesType, data }: CustomerTrendChartProps) {
  const [comparison, setComparison] = useState<'YoY' | 'MoM'>('YoY');
  const [sortConfig, setSortConfig] = useState<'thisDesc' | 'lastDesc' | 'diffDesc' | 'diffAsc'>('thisDesc');

  // Dynamically filter and sort based on the active comparison selection
  const activeData = data
    .filter(d => (comparison === 'YoY' ? d.cy > 0 || d.py > 0 : d.cm > 0 || d.pm > 0))
    .sort((a, b) => {
      const valAThis = comparison === 'YoY' ? a.cy : a.cm;
      const valALast = comparison === 'YoY' ? a.py : a.pm;
      const valBThis = comparison === 'YoY' ? b.cy : b.cm;
      const valBLast = comparison === 'YoY' ? b.py : b.pm;
      
      const diffA = valAThis - valALast;
      const diffB = valBThis - valBLast;

      switch (sortConfig) {
        case 'thisDesc': return valBThis - valAThis;
        case 'lastDesc': return valBLast - valALast;
        case 'diffDesc': return diffB - diffA; // Largest growth (positive) at top
        case 'diffAsc': return diffA - diffB;  // Largest decline (negative) at top
        default: return valBThis - valAThis;
      }
    });

  const isYoy = comparison === 'YoY';

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
        <h3 className="text-lg font-semibold text-mh-charcoal">
          Customer Performance Trend ({salesType})
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="border border-gray-200 rounded-md text-sm px-3 py-1.5 focus:ring-mh-green focus:border-mh-green bg-gray-50 text-mh-charcoal font-medium cursor-pointer shadow-sm"
            value={sortConfig}
            onChange={(e) => setSortConfig(e.target.value as any)}
          >
            <option value="thisDesc">Sort: Highest to Lowest (This Period)</option>
            <option value="lastDesc">Sort: Highest to Lowest (Last Period)</option>
            <option value="diffDesc">Sort: Biggest Growth (Pos to Neg)</option>
            <option value="diffAsc">Sort: Biggest Decline (Neg to Pos)</option>
          </select>
          <select
            className="border border-gray-200 rounded-md text-sm px-3 py-1.5 focus:ring-mh-green focus:border-mh-green bg-gray-50 text-mh-charcoal font-medium cursor-pointer shadow-sm"
            value={comparison}
            onChange={(e) => setComparison(e.target.value as 'YoY' | 'MoM')}
          >
            <option value="YoY">Compare: Year-over-Year</option>
            <option value="MoM">Compare: Month-over-Month</option>
          </select>
        </div>
      </div>
      <div className="h-[400px] w-full overflow-y-auto pr-2">
        {activeData.length > 0 ? (
          <ComparisonBarChart
            data={activeData}
            yAxisKey="name"
            yAxisWidth={140}
            bar1Key={isYoy ? 'cy' : 'cm'}
            bar1Name={isYoy ? 'Current Year' : 'Current Month'}
            bar2Key={isYoy ? 'py' : 'pm'}
            bar2Name={isYoy ? 'Previous Year' : 'Previous Month'}
            tooltipLabel1={isYoy ? 'CY Sales:' : 'Current Month:'}
            tooltipLabel2={isYoy ? 'PY Sales:' : 'Previous Month:'}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400">
            No customer data available for this comparison
          </div>
        )}
      </div>
    </div>
  );
}