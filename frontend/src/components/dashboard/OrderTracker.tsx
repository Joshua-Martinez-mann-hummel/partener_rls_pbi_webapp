import { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronUp, AlertCircle, Package, Download } from 'lucide-react';
import { useRecentOrders, type RecentOrder } from '../../hooks/useRecentOrders';
import { formatCurrency } from '../../utils/formatters';

interface OrderTrackerProps {
  repId: string | null | undefined;
}

type SortKey = keyof RecentOrder;

export function OrderTracker({ repId }: OrderTrackerProps) {
  const { orders, loading, error } = useRecentOrders(repId);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>({
    key: 'EnteredDate',
    direction: 'desc'
  });

  const handleSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredAndSortedOrders = useMemo(() => {
    let result = [...orders];

    // Apply Status Filter
    if (statusFilter !== 'All') {
      result = result.filter(order => order.Status === statusFilter);
    }

    // Apply Search Filter
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(order => 
        (order.Order_Number && order.Order_Number.toLowerCase().includes(lowerSearch)) ||
        (order.Invoice_Number && order.Invoice_Number.toLowerCase().includes(lowerSearch)) ||
        (order.Customer_Name && order.Customer_Name.toLowerCase().includes(lowerSearch))
      );
    }

    // Apply Sorting
    if (sortConfig) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];
        
        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return sortConfig.direction === 'asc' ? -1 : 1;
        if (bVal == null) return sortConfig.direction === 'asc' ? 1 : -1;

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [orders, searchTerm, statusFilter, sortConfig]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).format(date);
    } catch {
      return dateString;
    }
  };

  const handleExportCSV = () => {
    if (filteredAndSortedOrders.length === 0) return;

    const headers = ['Order Date', 'Order #', 'Customer', 'Category', 'Booked $', 'Invoiced $', 'Status'];
    const csvRows = [headers.join(',')];

    filteredAndSortedOrders.forEach(order => {
      const row = [
        formatDate(order.EnteredDate),
        order.Order_Number || '',
        `"${order.Customer_Name || ''}"`, // Quotes to handle potential commas in names
        `"${order.Category || ''}"`,
        order.Booked_Sales || 0,
        order.Invoiced_Sales || 0,
        order.Status || ''
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `OrderTracker_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Credit / Return': return 'bg-red-100 text-red-800 border-red-200';
      case 'Fully Invoiced': return 'bg-green-100 text-green-800 border-green-200';
      case 'Partially Invoiced': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Open / Pending': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-mh-green"></div>
        <span className="ml-3 text-gray-500 font-medium">Loading Live Orders...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 min-h-[300px] flex flex-col items-center justify-center text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mb-3" />
        <h3 className="text-lg font-semibold text-mh-charcoal">Failed to Load Orders</h3>
        <p className="text-gray-500 max-w-md">{error}</p>
      </div>
    );
  }

  const totalBooked = filteredAndSortedOrders.reduce((sum, order) => sum + (order.Booked_Sales || 0), 0);
  const totalInvoiced = filteredAndSortedOrders.reduce((sum, order) => sum + (order.Invoiced_Sales || 0), 0);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden flex flex-col">
      {/* Header & Controls */}
      <div className="p-6 border-b border-gray-100 bg-gray-50/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center">
            <Package className="h-6 w-6 text-mh-green mr-2" />
            <h3 className="text-xl font-bold text-mh-charcoal">Live Order Tracker</h3>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Search className="h-4 w-4 text-gray-400" /></div>
              <input type="text" placeholder="Search Order, Invoice, or Customer..." className="pl-9 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-mh-green focus:border-mh-green outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md text-sm bg-white text-gray-700 focus:ring-mh-green focus:border-mh-green outline-none cursor-pointer" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Fully Invoiced">Fully Invoiced</option>
              <option value="Partially Invoiced">Partially Invoiced</option>
              <option value="Open / Pending">Open / Pending</option>
              <option value="Credit / Return">Credit / Return</option>
              <option value="Unknown">Unknown</option>
            </select>
            <button
              onClick={handleExportCSV}
              disabled={filteredAndSortedOrders.length === 0}
              className="w-full sm:w-auto flex items-center justify-center px-4 py-2 bg-mh-green text-white rounded-md text-sm font-medium hover:bg-mh-green-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </button>
          </div>
        </div>
      </div>
      {/* Table */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-left text-sm whitespace-nowrap relative">
          <thead className="bg-gray-100 text-gray-600 sticky top-0 z-10 shadow-sm">
            <tr>
              {['EnteredDate:Order Date', 'Order_Number:Order #', 'Customer_Name:Customer', 'Category:Category', 'Booked_Sales:Booked $', 'Invoiced_Sales:Invoiced $', 'Status:Status'].map((col) => {
                const [key, label] = col.split(':');
                const alignRight = key.includes('Sales');
                return (
                  <th key={key} className={`px-6 py-3 font-semibold cursor-pointer hover:bg-gray-200 transition-colors ${alignRight ? 'text-right' : ''}`} onClick={() => handleSort(key as SortKey)}>
                    <div className={`flex items-center ${alignRight ? 'justify-end' : ''}`}>{label} {sortConfig?.key === key ? (sortConfig.direction === 'asc' ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />) : null}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {filteredAndSortedOrders.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">No matching orders found.</td></tr>
            ) : (
              filteredAndSortedOrders.map((order, idx) => (
                <tr key={`${order.Order_Number}-${idx}`} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3">{formatDate(order.EnteredDate)}</td>
                  <td className="px-6 py-3 font-medium text-mh-charcoal">{order.Order_Number}</td>
                  <td className="px-6 py-3"><div className="truncate max-w-[200px]" title={order.Customer_Name}>{order.Customer_Name}</div><div className="text-xs text-gray-400">#{order.Customer_Number}</div></td>
                  <td className="px-6 py-3"><span className="truncate max-w-[150px] inline-block" title={order.Category}>{order.Category}</span></td>
                  <td className="px-6 py-3 text-right font-medium text-gray-600">{formatCurrency(order.Booked_Sales)}</td>
                  <td className="px-6 py-3 text-right font-medium text-mh-green">{formatCurrency(order.Invoiced_Sales)}</td>
                  <td className="px-6 py-3"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(order.Status)}`}>{order.Status}</span></td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="bg-gray-50 font-bold text-gray-800 border-t-2 border-gray-200 sticky bottom-0 z-20 shadow-sm">
            <tr>
              <td className="px-6 py-4 text-right" colSpan={4}>Totals ({filteredAndSortedOrders.length} orders):</td>
              <td className="px-6 py-4 text-right text-gray-600">{formatCurrency(totalBooked)}</td>
              <td className="px-6 py-4 text-right text-mh-green">{formatCurrency(totalInvoiced)}</td>
              <td className="px-6 py-4"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}