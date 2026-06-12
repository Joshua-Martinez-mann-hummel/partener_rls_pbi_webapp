import React, { useState } from 'react';
import { BarChart, Bar, ResponsiveContainer, XAxis } from 'recharts';
import { formatCurrency } from '../../utils/formatters';
import { Building, Users } from 'lucide-react';

interface GrowthMetric {
  name: string;
  cySales: number;
}

interface NewCustomerMetric extends GrowthMetric {
  monthlySales: number[];
}

interface NewLocationMetric extends GrowthMetric {
  customers: { name: string; sales: number }[];
}

interface NewGrowthProps {
  customers: NewCustomerMetric[];
  locations: NewLocationMetric[];
}

const monthNames = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

function GrowthList({ title, icon: Icon, items, onRowClick, expandedRow }: { title: string, icon: React.ElementType, items: any[], onRowClick: (name: string) => void, expandedRow: string | null }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 flex-1">
      <div className="p-4 border-b border-gray-100 flex items-center">
        <Icon className="h-5 w-5 text-mh-green mr-3" />
        <h4 className="font-semibold text-mh-charcoal">{title}</h4>
      </div>
      <div className="overflow-y-auto max-h-72">
        {items.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-4">None found for this selection.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map(item => (
              <li 
                key={item.name} 
                className="px-4 py-2 text-sm hover:bg-gray-50 cursor-pointer"
                onClick={() => onRowClick(item.name)}
              >
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-700 truncate pr-4">{item.name}</span>
                  <span className="font-bold text-mh-green">{formatCurrency(item.cySales)}</span>
                </div>
                {expandedRow === item.name && 'monthlySales' in item && (
                  <div className="mt-2 h-16 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={item.monthlySales.map((sale: number, i: number) => ({ name: monthNames[i], sales: sale }))}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                        <Bar dataKey="sales" fill="#00823c" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {expandedRow === item.name && 'customers' in item && (
                  <div className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded max-h-40 overflow-y-auto">
                    <ul className="divide-y divide-gray-200">
                      {item.customers.map((c: any) => (
                        <li key={c.name} className="flex justify-between items-center py-1">
                          <span className="truncate pr-2" title={c.name}>{c.name}</span>
                          <span className="font-medium text-mh-charcoal">{formatCurrency(c.sales)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function NewGrowth({ customers, locations }: NewGrowthProps) {
  const [expandedCity, setExpandedCity] = useState<string | null>(null);
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);

  const handleCityClick = (cityName: string) => {
    setExpandedCity(prev => (prev === cityName ? null : cityName));
  };

  const handleCustomerClick = (customerName: string) => {
    setExpandedCustomer(prev => (prev === customerName ? null : customerName));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <div className="lg:col-span-1">
        <GrowthList 
          title="Net-New Customers (Click for CY ramp-up)"
          icon={Users}
          items={customers}
          onRowClick={handleCustomerClick}
          expandedRow={expandedCustomer}
        />
      </div>
      <div className="lg:col-span-2">
        <GrowthList 
          title="Net-New Cities (Click for customers)"
          icon={Building}
          items={locations}
          onRowClick={handleCityClick}
          expandedRow={expandedCity}
        />
      </div>
    </div>
  );
}