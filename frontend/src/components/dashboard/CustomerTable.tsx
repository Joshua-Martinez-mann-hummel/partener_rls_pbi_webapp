import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

type CustomerHierarchy = Record<string, Record<string, Record<string, { cySales: number; cyQty: number; pySales: number; pyQty: number }>>>;

interface CustomerTableProps {
  salesType: 'Invoiced' | 'Booked';
  data: CustomerHierarchy;
  currentYear: number;
}

export function CustomerTable({ salesType, data, currentYear }: CustomerTableProps) {
  const [showComparison, setShowComparison] = useState(false);
  const [expandedCustomers, setExpandedCustomers] = useState<Set<string>>(new Set());
  const [expandedStates, setExpandedStates] = useState<Set<string>>(new Set());

  const toggleCustomer = (customer: string) => {
    const next = new Set(expandedCustomers);
    if (next.has(customer)) next.delete(customer);
    else next.add(customer);
    setExpandedCustomers(next);
  };

  const toggleState = (stateKey: string) => {
    const next = new Set(expandedStates);
    if (next.has(stateKey)) next.delete(stateKey);
    else next.add(stateKey);
    setExpandedStates(next);
  };

  const customers = Object.keys(data).sort();
  const pyYear = currentYear - 1;

  const calcDelta = (cy: number, py: number) => {
    if (py === 0) return cy > 0 ? 100 : 0;
    return ((cy - py) / py) * 100;
  };

  const renderDelta = (delta: number) => {
    if (!isFinite(delta) || isNaN(delta)) return <span className="text-gray-400">-</span>;
    const isPositive = delta > 0;
    const isNegative = delta < 0;
    const color = isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-500';
    return (
      <span className={`${color} font-medium`}>
        {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
      </span>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-mh-charcoal">Customer Drill-down (CY)</h3>
        <label className="flex items-center cursor-pointer">
          <div className="relative">
            <input type="checkbox" className="sr-only" checked={showComparison} onChange={() => setShowComparison(!showComparison)} />
            <div className={`block w-10 h-6 rounded-full transition-colors ${showComparison ? 'bg-mh-green' : 'bg-gray-300'}`}></div>
            <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${showComparison ? 'transform translate-x-4' : ''}`}></div>
          </div>
          <div className="ml-3 text-sm font-medium text-gray-700">YoY Comparison</div>
        </label>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="px-6 py-3 font-medium border-b border-gray-200">Customer / State / City</th>
              {!showComparison ? (
                <>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">{salesType} Qty ({currentYear})</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">{salesType} Sales ({currentYear})</th>
                </>
              ) : (
                <>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">Qty ({pyYear})</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">Qty ({currentYear})</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">% Qty Delta</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">Sales ({pyYear})</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">Sales ({currentYear})</th>
                  <th className="px-6 py-3 font-medium text-right border-b border-gray-200">% Sales Delta</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={showComparison ? 7 : 3} className="px-6 py-8 text-center text-gray-500">
                  No customer data available
                </td>
              </tr>
            ) : (
              customers.map(customer => {
                const isCustExpanded = expandedCustomers.has(customer);
                const states = data[customer];
                
                let custCySales = 0, custCyQty = 0, custPySales = 0, custPyQty = 0;
                
                Object.values(states).forEach(cities => {
                  Object.values(cities).forEach(metrics => {
                    custCySales += metrics.cySales;
                    custCyQty += metrics.cyQty;
                    custPySales += metrics.pySales;
                    custPyQty += metrics.pyQty;
                  });
                });

                return (
                  <React.Fragment key={customer}>
                    <tr 
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => toggleCustomer(customer)}
                    >
                      <td className="px-6 py-3">
                        <div className="font-medium flex items-center text-mh-green">
                          {isCustExpanded ? <ChevronDown className="h-4 w-4 mr-2" /> : <ChevronRight className="h-4 w-4 mr-2" />}
                          {customer}
                        </div>
                      </td>
                      {!showComparison ? (
                        <>
                          <td className="px-6 py-3 text-right text-gray-600">{custCyQty.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right font-medium">{formatCurrency(custCySales)}</td>
                        </>
                      ) : (
                        <>
                          <td className="px-6 py-3 text-right text-gray-500">{custPyQty.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right text-gray-600">{custCyQty.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right">{renderDelta(calcDelta(custCyQty, custPyQty))}</td>
                          <td className="px-6 py-3 text-right text-gray-500">{formatCurrency(custPySales)}</td>
                          <td className="px-6 py-3 text-right font-medium">{formatCurrency(custCySales)}</td>
                          <td className="px-6 py-3 text-right">{renderDelta(calcDelta(custCySales, custPySales))}</td>
                        </>
                      )}
                    </tr>
                    
                    {isCustExpanded && Object.keys(states).sort().map(state => {
                      const stateId = `${customer}-${state}`;
                      const isStateExpanded = expandedStates.has(stateId);
                      const cities = states[state];
                      
                      let stateCySales = 0, stateCyQty = 0, statePySales = 0, statePyQty = 0;
                      Object.values(cities).forEach(metrics => {
                        stateCySales += metrics.cySales;
                        stateCyQty += metrics.cyQty;
                        statePySales += metrics.pySales;
                        statePyQty += metrics.pyQty;
                      });

                      return (
                        <React.Fragment key={stateId}>
                          <tr 
                            className="bg-gray-50/50 hover:bg-gray-100 cursor-pointer transition-colors border-t border-dashed border-gray-100"
                            onClick={() => toggleState(stateId)}
                          >
                            <td className="px-6 py-2 pl-12">
                              <div className="flex items-center text-gray-600">
                                {isStateExpanded ? <ChevronDown className="h-4 w-4 mr-2" /> : <ChevronRight className="h-4 w-4 mr-2" />}
                                {state}
                              </div>
                            </td>
                            {!showComparison ? (
                              <>
                                <td className="px-6 py-2 text-right text-gray-500 text-xs">{stateCyQty.toLocaleString()}</td>
                                <td className="px-6 py-2 text-right text-sm text-mh-green font-medium">{formatCurrency(stateCySales)}</td>
                              </>
                            ) : (
                              <>
                                <td className="px-6 py-2 text-right text-gray-400 text-xs">{statePyQty.toLocaleString()}</td>
                                <td className="px-6 py-2 text-right text-gray-500 text-xs">{stateCyQty.toLocaleString()}</td>
                                <td className="px-6 py-2 text-right text-xs">{renderDelta(calcDelta(stateCyQty, statePyQty))}</td>
                                <td className="px-6 py-2 text-right text-gray-400 text-xs">{formatCurrency(statePySales)}</td>
                                <td className="px-6 py-2 text-right text-sm text-mh-green font-medium">{formatCurrency(stateCySales)}</td>
                                <td className="px-6 py-2 text-right text-xs">{renderDelta(calcDelta(stateCySales, statePySales))}</td>
                              </>
                            )}
                          </tr>

                          {isStateExpanded && Object.keys(cities).sort().map(city => {
                            const metrics = cities[city];
                            return (
                              <tr key={`${stateId}-${city}`} className="bg-gray-50">
                                <td className="px-6 py-2 pl-20">
                                  <div className="text-gray-500 text-xs flex items-center">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mr-2"></span>
                                    {city}
                                  </div>
                                </td>
                                {!showComparison ? (
                                  <>
                                    <td className="px-6 py-2 text-right text-gray-400 text-xs">{metrics.cyQty.toLocaleString()}</td>
                                    <td className="px-6 py-2 text-right text-gray-500 text-xs">{formatCurrency(metrics.cySales)}</td>
                                  </>
                                ) : (
                                  <>
                                    <td className="px-6 py-2 text-right text-gray-400 text-xs">{metrics.pyQty.toLocaleString()}</td>
                                    <td className="px-6 py-2 text-right text-gray-500 text-xs">{metrics.cyQty.toLocaleString()}</td>
                                    <td className="px-6 py-2 text-right text-xs">{renderDelta(calcDelta(metrics.cyQty, metrics.pyQty))}</td>
                                    <td className="px-6 py-2 text-right text-gray-400 text-xs">{formatCurrency(metrics.pySales)}</td>
                                    <td className="px-6 py-2 text-right text-gray-500 text-xs">{formatCurrency(metrics.cySales)}</td>
                                    <td className="px-6 py-2 text-right text-xs">{renderDelta(calcDelta(metrics.cySales, metrics.pySales))}</td>
                                  </>
                                )}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
