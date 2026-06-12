import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { formatCurrency } from '../../utils/formatters';

interface ComparisonBarChartProps {
  data: any[];
  yAxisKey: string;
  yAxisWidth?: number;
  bar1Key: string;
  bar1Name: string;
  bar2Key: string;
  bar2Name: string;
  tooltipLabel1: string;
  tooltipLabel2: string;
}

export function ComparisonBarChart({
  data,
  yAxisKey,
  yAxisWidth = 80,
  bar1Key,
  bar1Name,
  bar2Key,
  bar2Name,
  tooltipLabel1,
  tooltipLabel2
}: ComparisonBarChartProps) {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border-2 border-mh-green p-3 rounded-lg shadow-lg min-w-[150px]">
          <p className="text-mh-charcoal font-bold mb-2 border-b border-gray-100 pb-1">{label}</p>
          <div className="flex justify-between items-center text-sm py-0.5">
            <span className="font-medium text-gray-500 mr-4">{tooltipLabel1}</span>
            <span className="font-bold text-mh-green">
              {formatCurrency(payload.find((p: any) => p.dataKey === bar1Key)?.value || 0)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm py-0.5">
            <span className="font-medium text-gray-500 mr-4">{tooltipLabel2}</span>
            <span className="font-bold text-gray-400">
              {formatCurrency(payload.find((p: any) => p.dataKey === bar2Key)?.value || 0)}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ height: Math.max(380, data.length * 50), width: '100%' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" opacity={0.5} />
          <XAxis 
            type="number" 
            tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
            tickLine={false} axisLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} 
          />
          <YAxis 
            dataKey={yAxisKey} type="category" tickLine={false} axisLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} width={yAxisWidth}
          />
          <Tooltip cursor={{ fill: '#f3f4f6' }} content={<CustomTooltip />} />
          <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: '10px' }} />
          <Bar dataKey={bar1Key} name={bar1Name} fill="#00823c" radius={[0, 4, 4, 0]} barSize={16} />
          <Bar dataKey={bar2Key} name={bar2Name} fill="#9ca3af" radius={[0, 4, 4, 0]} barSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}