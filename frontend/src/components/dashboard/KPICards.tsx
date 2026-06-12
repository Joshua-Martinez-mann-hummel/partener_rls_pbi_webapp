import React from 'react';
import { ArrowDownRight, ArrowUpRight, TrendingUp, Activity, Package, CalendarDays } from 'lucide-react';
import { formatCurrency, formatPercentage } from '../../utils/formatters';

export interface KpiValue {
  cy: number;
  prev: number;
  delta: number;
}

interface KPICardsProps {
  salesType: 'Invoiced' | 'Booked';
  kpis: {
    ytdSales: KpiValue;
    ytdQty: KpiValue;
    mtdSales: KpiValue;
    monthYoySales: KpiValue;
    momSales: KpiValue;
  };
}

const formatUnits = (value: number) => value.toLocaleString();

function KpiCard({ title, kpi, format, vsLabel, icon: Icon, iconColorClass, borderColorClass }: { title: string, kpi: KpiValue, format: (val: number) => string, vsLabel: string, icon: React.ElementType, iconColorClass: string, borderColorClass: string }) {
  const { cy, prev, delta } = kpi;
  const deltaColor = delta >= 0 ? 'text-green-600' : 'text-red-600';
  const DeltaIcon = delta >= 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <div className={`bg-white rounded-lg p-6 shadow-sm border border-gray-100 border-l-4 ${borderColorClass}`}>
      <div className="flex items-center justify-between pb-2">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <Icon className={`h-5 w-5 ${iconColorClass}`} />
      </div>
      <div className="text-2xl font-bold text-mh-charcoal">
        {format(cy)}
      </div>
      <div className="flex justify-between items-center mt-2">
        <p className="text-xs text-gray-500">vs {format(prev)} {vsLabel}</p>
        <div className={`flex items-center text-xs font-semibold ${deltaColor}`}>
          {isFinite(delta) && <DeltaIcon className="h-4 w-4" />}
          <span>{isFinite(delta) ? formatPercentage(delta) : 'N/A'}</span>
        </div>
      </div>
    </div>
  );
}

export function KPICards({ salesType, kpis }: KPICardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
      <KpiCard
        title={`YTD ${salesType} Sales`}
        kpi={kpis.ytdSales}
        format={formatCurrency}
        vsLabel="PY"
        icon={Activity}
        iconColorClass="text-mh-green"
        borderColorClass="border-l-mh-green"
      />
      <KpiCard
        title={`YTD Units Sold`}
        kpi={kpis.ytdQty}
        format={formatUnits}
        vsLabel="PY"
        icon={Package}
        iconColorClass="text-mh-yellow"
        borderColorClass="border-l-mh-yellow"
      />
      <KpiCard
        title={`MTD ${salesType} Sales`}
        kpi={kpis.mtdSales}
        format={formatCurrency}
        vsLabel="Same Month PY"
        icon={CalendarDays}
        iconColorClass="text-blue-500"
        borderColorClass="border-l-blue-500"
      />
      <KpiCard
        title="Month YoY Diff"
        kpi={kpis.monthYoySales}
        format={(val) => (val > 0 ? '+' : '') + formatCurrency(val)}
        vsLabel="Same Month PY"
        icon={TrendingUp}
        iconColorClass="text-emerald-500"
        borderColorClass="border-l-emerald-500"
      />
      <KpiCard
        title="MoM Diff"
        kpi={kpis.momSales}
        format={(val) => (val > 0 ? '+' : '') + formatCurrency(val)}
        vsLabel="Prev. Month"
        icon={TrendingUp}
        iconColorClass="text-indigo-500"
        borderColorClass="border-l-indigo-500"
      />
    </div>
  );
}
