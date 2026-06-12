import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { formatCurrency } from '../../utils/formatters';

interface MonthlyChartProps {
  salesType: 'Invoiced' | 'Booked';
  data: { month: string; pySales: number; cySales: number }[];
}

export function MonthlyChart({ salesType, data }: MonthlyChartProps) {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border-2 border-mh-green p-3 rounded-lg shadow-lg min-w-[150px]">
          <p className="text-mh-charcoal font-bold mb-2 border-b border-gray-100 pb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between items-center text-sm py-0.5">
              <span style={{ color: entry.color }} className="font-medium mr-4">
                {entry.name}:
              </span>
              <span className="font-bold text-mh-charcoal">
                {formatCurrency(entry.value)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div id="monthly-chart-container" className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-mh-charcoal">
          PY vs CY {salesType} Sales by Month
        </h3>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
          >
            <defs>
              <linearGradient id="colorCy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00823c" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="#00823c" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.5} />
            <XAxis 
              dataKey="month" 
              tickLine={false} 
              axisLine={false} 
              tick={{ fill: '#6B7280', fontSize: 12 }} 
              dy={10}
            />
            <YAxis 
              tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
              tickLine={false} 
              axisLine={false} 
              tick={{ fill: '#6B7280', fontSize: 12 }} 
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#e5e7eb', strokeWidth: 1, strokeDasharray: '5 5', fill: 'transparent' }} />
            <Legend wrapperStyle={{ paddingTop: '10px' }} />
            
            <Line 
              type="monotone" 
              dataKey="pySales" 
              name="Previous Year" 
              stroke="#9ca3af" 
              strokeWidth={2}
              strokeDasharray="5 5" 
              dot={false}
              activeDot={{ r: 5, fill: '#9ca3af', stroke: '#fff', strokeWidth: 2 }}
            />
            <Area 
              type="monotone" 
              dataKey="cySales" 
              name="Current Year" 
              stroke="#00823c" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorCy)" 
              activeDot={{ r: 6, fill: '#00823c', stroke: '#fff', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
