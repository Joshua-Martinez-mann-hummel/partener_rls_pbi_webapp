import { useState } from 'react';
import {
  PieChart,
  Pie,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  Sector
} from 'recharts';
import { formatCurrency, formatPercentage } from '../../utils/formatters';

interface CategoryChartProps {
  salesType: 'Invoiced' | 'Booked';
  data: { name: string; value: number }[];
}

const COLORS = ['#00823c', '#ffb81c', '#005b31', '#6b7280', '#9ca3af', '#d1d5db', '#1f2937'];

const renderActiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
};

export function CategoryChart({ salesType, data }: CategoryChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value;
      const percent = total > 0 ? (value / total) * 100 : 0;
      
      return (
        <div className="bg-white border-2 border-mh-green p-3 rounded-lg shadow-lg min-w-[150px]">
          <p className="text-mh-charcoal font-bold mb-1 border-b border-gray-100 pb-1">{payload[0].name}</p>
          <div className="flex justify-between items-center text-sm py-1">
            <span className="font-medium text-gray-500 mr-4">Sales:</span>
            <span className="font-bold text-mh-charcoal">{formatCurrency(value)}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="font-medium text-gray-500 mr-4">Share:</span>
            <span className="font-bold text-mh-green">{formatPercentage(percent)}</span>
          </div>
        </div>
      );
    }
    return null;
  };
  
  const renderCustomLegend = (props: any) => {
    const { payload } = props;
    return (
      <ul className="flex flex-wrap justify-center gap-4 pt-4 mt-2 border-t border-gray-100">
        {payload.map((entry: any, index: number) => {
          const itemIndex = data.findIndex(d => d.name === entry.value);
          const val = itemIndex >= 0 ? data[itemIndex].value : 0;
          return (
            <li 
              key={`item-${index}`} 
              className="flex items-center text-xs cursor-pointer transition-opacity duration-200"
              onMouseEnter={() => setActiveIndex(itemIndex)}
              onMouseLeave={() => setActiveIndex(undefined)}
              style={{ opacity: activeIndex === undefined || activeIndex === itemIndex ? 1 : 0.4 }}
            >
              <span 
                className="w-3 h-3 rounded-full mr-2 inline-block" 
                style={{ backgroundColor: entry.color }}
              ></span>
              <span className="text-gray-600 mr-1 font-medium">{entry.value}:</span>
              <span className="text-mh-charcoal font-bold">{formatCurrency(val)}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div id="category-chart-container" className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col">
      <h3 className="text-lg font-semibold text-mh-charcoal mb-4">
        CY {salesType} Sales by Category
      </h3>
      <div className="flex-grow w-full min-h-[280px]">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                // @ts-ignore - Recharts types are occasionally outdated
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(undefined)}
              >
                {data.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend content={renderCustomLegend} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400">
            No category data available
          </div>
        )}
      </div>
    </div>
  );
}
