import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import type { PerformanceRecord } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface DebugUnknownLocationsProps {
  data: PerformanceRecord[];
}

export function DebugUnknownLocations({ data }: DebugUnknownLocationsProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!data || data.length === 0) {
    return null;
  }

  // Sort to bring highest invoiced sales to the top to see the most impactful missing data first
  const sortedData = [...data].sort((a, b) => (b.Invoiced_Sales || 0) - (a.Invoiced_Sales || 0));

  return (
    <div className="mb-8 bg-orange-50 rounded-lg shadow-sm border border-orange-200">
      <div 
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-orange-100/50 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center text-orange-800">
          <AlertTriangle className="h-5 w-5 mr-3 flex-shrink-0" />
          <h3 className="font-semibold text-sm">
            Diagnostic: {data.length} Records with Unknown / Missing Locations
          </h3>
        </div>
        <div className="text-orange-600">
          {isOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </div>
      </div>

      {isOpen && (
        <div className="p-4 border-t border-orange-200 overflow-x-auto max-h-[500px] overflow-y-auto bg-white/50">
          <div className="mb-4 text-xs text-orange-800 bg-orange-100 p-3 rounded border border-orange-200">
            <strong>Data Source Breakdown:</strong> The Sales Data (Bookings/Invoices) provides the <strong>Customer Number</strong> and <strong>Address Code</strong>. 
            This is matched against the Geo Mapping file to find the corresponding <strong>City</strong> and <strong>State</strong>. 
            If City or State is missing, it means the Geo Mapping file is either missing the exact <code>Customer_Number + Address_Code</code> combination, or those fields are simply blank in the mapping file.
          </div>
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="text-orange-900 sticky top-0 bg-orange-100 shadow-sm">
              <tr>
                <th className="px-4 py-3 font-semibold rounded-tl-md">Year/Month</th>
                <th className="px-4 py-3 font-semibold">Customer (Sales Data)</th>
                <th className="px-4 py-3 font-semibold">Address Code (Sales Data)</th>
                <th className="px-4 py-3 font-semibold">City (Geo Mapping)</th>
                <th className="px-4 py-3 font-semibold">State (Geo Mapping)</th>
                <th className="px-4 py-3 font-semibold text-right rounded-tr-md">Invoiced Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-100 text-gray-700">
              {sortedData.slice(0, 1000).map((row, i) => (
                <tr key={i} className="hover:bg-white transition-colors">
                  <td className="px-4 py-2">{row.Year}-{row.Month}</td>
                  <td className="px-4 py-2 font-medium">
                    {row.Customer_Name || 'Unknown Name'} <span className="text-gray-500 font-normal">(#{row.Customer_Number || 'N/A'})</span>
                  </td>
                  <td className="px-4 py-2 text-gray-500">{row.Address_Code || 'N/A'}</td>
                  <td className="px-4 py-2 text-red-600 font-mono text-xs">{row.City === '' ? '<Missing Match>' : (row.City || 'null')}</td>
                  <td className="px-4 py-2 text-red-600 font-mono text-xs">{row.State === '' ? '<Missing Match>' : (row.State || 'null')}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(row.Invoiced_Sales || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}