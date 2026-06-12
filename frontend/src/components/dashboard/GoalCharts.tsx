import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, CartesianGrid, XAxis, YAxis, Legend, Bar } from 'recharts';
import { formatCurrency } from '../../utils/formatters';

interface Goal {
  target: number;
  current: number;
  monthTarget: number;
  monthCurrent: number;
  name: string;
  items: { name: string; current: number; target: number }[];
  stateItems?: { name: string; current: number; target: number }[];
  monthlyTrend: { month: string; target: number; current: number }[];
}

interface GoalChartsProps {
  rep1Goal: Goal;
  rep2Goal: Goal;
}

export function GoalCharts({ rep1Goal, rep2Goal }: GoalChartsProps) {
  const [activeView, setActiveView] = useState<'rep1' | 'rep2'>('rep1');
  const [rep2View, setRep2View] = useState<'city' | 'state'>('city');
  const [timeframe, setTimeframe] = useState<'YTD' | 'Month'>('YTD');

  const activeGoal = activeView === 'rep1' ? rep1Goal : rep2Goal;
  const color = activeView === 'rep1' ? "#00823c" : "#005b31";

  const renderGauge = (goal: Goal) => {
    const { name } = goal;
    const target = timeframe === 'YTD' ? goal.target : goal.monthTarget;
    const current = timeframe === 'YTD' ? goal.current : goal.monthCurrent;
    const percentage = target > 0 ? (current / target) * 100 : 0;
    
    // Ensure we don't break the chart if they over-achieved their goal (value > target)
    const achieved = Math.min(current, target);
    const remaining = Math.max(0, target - current);

    const data = [
      { name: 'Achieved', value: achieved },
      { name: 'Remaining', value: remaining }
    ];

    return (
      <div className="flex flex-col items-center justify-center relative w-full lg:w-1/3 border-r border-gray-100 pr-0 lg:pr-6 mb-6 lg:mb-0">
        <div className="flex items-center justify-between w-full mb-1">
          <p className="text-sm font-semibold text-mh-charcoal text-center flex-1">{name}</p>
        </div>
        <div className="flex bg-gray-100 p-0.5 rounded border border-gray-200 mb-2 z-10">
          <button onClick={() => setTimeframe('YTD')} className={`px-2 py-1 text-xs font-medium rounded transition-colors ${timeframe === 'YTD' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>YTD</button>
          <button onClick={() => setTimeframe('Month')} className={`px-2 py-1 text-xs font-medium rounded transition-colors ${timeframe === 'Month' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Selected Month</button>
        </div>
        <p className="text-xs text-gray-400 mb-4 text-center">Overall Progress</p>

        <div className="h-48 w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="80%" // Pushes the center down so the semi-circle fills the space
                startAngle={180}
                endAngle={0}
                innerRadius="70%"
                outerRadius="100%"
                dataKey="value"
                stroke="none"
                isAnimationActive={true}
              >
                <Cell fill={color} />
                <Cell fill="#f3f4f6" />
              </Pie>
              <Tooltip
                formatter={(value: any) => formatCurrency(Number(value))}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute bottom-0 left-0 w-full text-center flex flex-col pb-2">
            <span className="text-4xl font-bold text-mh-charcoal">{percentage.toFixed(1)}%</span>
            <span className="text-sm font-medium text-gray-500 mt-2">
              {formatCurrency(current)} <span className="text-gray-300 mx-1">/</span> {formatCurrency(target)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderBarChart = (goal: Goal) => {
    let activeGoalItems = goal.items;
    if (activeView === 'rep2' && rep2View === 'state' && goal.stateItems) {
      activeGoalItems = goal.stateItems;
    }

    const minWidth = Math.max(100, activeGoalItems.length * 50); // Scale width based on number of items so columns aren't squished

    return (
      <div className="w-full lg:w-2/3 pl-0 lg:pl-6 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-mh-charcoal">Itemized Performance vs Goals</p>
          {activeView === 'rep2' && (
            <div className="flex bg-gray-100 p-0.5 rounded border border-gray-200">
              <button onClick={() => setRep2View('city')} className={`px-2 py-1 text-xs font-medium rounded transition-colors ${rep2View === 'city' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>City/State</button>
              <button onClick={() => setRep2View('state')} className={`px-2 py-1 text-xs font-medium rounded transition-colors ${rep2View === 'state' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>State Only</button>
            </div>
          )}
        </div>
        <div className="w-full overflow-x-auto pb-4">
          {activeGoalItems.length > 0 ? (
            <div style={{ width: `${minWidth}px`, minWidth: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeGoalItems} margin={{ top: 10, right: 10, left: 10, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b7280' }} tickLine={false} axisLine={false} interval={0} angle={-45} textAnchor="end" />
                  <YAxis tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#6b7280' }} width={50} />
                  <Tooltip formatter={(value: any) => formatCurrency(Number(value))} cursor={{ fill: '#f3f4f6', opacity: 0.4 }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: '10px' }} />
                  <Bar dataKey="target" name={`${timeframe === 'YTD' ? 'YTD' : 'Month'} Goal`} fill="#d1d5db" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="current" name={`${timeframe === 'YTD' ? 'YTD' : 'Month'} Actual`} fill={color} radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-gray-400 text-sm">
              No itemized goal data found for current selection.
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTrendChart = (goal: Goal) => {
    return (
      <div className="w-full mt-6 pt-6 border-t border-gray-100">
        <p className="text-sm font-semibold text-mh-charcoal mb-4">Monthly Trend vs Goals</p>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={goal.monthlyTrend} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.5} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#6b7280' }} width={50} />
              <Tooltip formatter={(value: any) => formatCurrency(Number(value))} cursor={{ fill: '#f3f4f6', opacity: 0.4 }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: '10px' }} />
              <Bar dataKey="target" name="Monthly Goal" fill="#d1d5db" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="current" name="Monthly Actual" fill={color} radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b border-gray-100 pb-4">
        <h3 className="text-lg font-semibold text-mh-charcoal">Performance vs Goals</h3>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setActiveView('rep1')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeView === 'rep1' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Ship-To Rep 1</button>
          <button onClick={() => setActiveView('rep2')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeView === 'rep2' ? 'bg-white text-mh-green shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Ship-To Rep 2</button>
        </div>
      </div>
      <div className="flex flex-col lg:flex-row w-full">
        {renderGauge(activeGoal)}
        {renderBarChart(activeGoal)}
      </div>
      {renderTrendChart(activeGoal)}
    </div>
  );
}