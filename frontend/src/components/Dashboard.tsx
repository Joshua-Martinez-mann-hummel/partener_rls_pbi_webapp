import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchRepData, fetchMetadata } from '../services/dataService';
import { useDashboardMetrics, type FilterState } from '../hooks/useDashboardMetrics';
import type { PerformanceRecord } from '../types';
import { KPICards } from './dashboard/KPICards';
import { MonthlyChart } from './dashboard/MonthlyChart';
import { CategoryChart } from './dashboard/CategoryChart';
import { CustomerTrendChart } from './dashboard/CustomerTrendChart';
import { StateChart } from './dashboard/StateChart';
import { GoalCharts } from './dashboard/GoalCharts';
import { CustomerTable } from './dashboard/CustomerTable';
import { ControlBar } from './dashboard/ControlBar';
import { NewGrowth } from './dashboard/NewGrowth';
import { OrderTracker } from './dashboard/OrderTracker';
import { DebugUnknownLocations } from './dashboard/DebugUnknownLocations';
import { LogOut, LayoutDashboard } from 'lucide-react';

export function Dashboard() {
  const { user, repInfo, logout } = useAuth();
  const [data, setData] = useState<PerformanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({});
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!repInfo) return;
      
      setLoading(true);
      setError(null);
      try {
        const records = await fetchRepData(repInfo.repId);
        setData(records);
        const metaDate = await fetchMetadata();
        setLastUpdated(metaDate || new Date());
      } catch (err: any) {
        setError(err.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [repInfo]);

  const metrics = useDashboardMetrics(data, filters);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mh-bg">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-mh-green"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mh-bg">
        <div className="bg-red-50 text-red-700 p-6 rounded-lg max-w-lg shadow-sm border border-red-200">
          <h2 className="text-lg font-bold mb-2">Error Loading Dashboard</h2>
          <p>{error}</p>
          <button 
            onClick={logout}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
    <style>{`
      #root {
        max-width: none !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
      }
    `}</style>
    <div className="min-h-screen bg-mh-bg pb-12 font-sans text-mh-charcoal">
      {/* Header */}
      <header className="bg-mh-green shadow-md border-b border-mh-green-dark">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <LayoutDashboard className="h-8 w-8 text-mh-yellow mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Partner Performance
              </h1>
              <p className="text-sm text-mh-yellow font-medium mt-0.5 opacity-90">
                Rep ID: <span className="font-bold text-white">{repInfo?.repId === 'ALL' ? 'Internal' : repInfo?.repId}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-white/90 hidden sm:block font-medium">
              {user?.email}
            </span>
            <button
              onClick={logout}
              className="flex items-center text-sm font-semibold text-white bg-mh-green-dark/50 hover:bg-mh-green-dark px-3 py-1.5 rounded-md transition-colors"
            >
              <LogOut className="h-4 w-4 mr-1.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {data.length > 0 && (
        <ControlBar data={data} filters={filters} setFilters={setFilters} lastUpdated={lastUpdated} userRole={repInfo?.role} />
      )}

      <main className="w-full px-4 sm:px-6 lg:px-8 mt-6">
        {data.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow-sm text-center border border-gray-100">
            <h2 className="text-xl font-medium text-mh-charcoal mb-2">No Data Available</h2>
            <p className="text-gray-500">There are no performance records found for your Rep ID ({repInfo?.repId}).</p>
          </div>
        ) : (
          <>
            <KPICards salesType={metrics.salesType} kpis={metrics.kpis} />
            
            {repInfo?.role === 'internal' && (
              <GoalCharts rep1Goal={metrics.rep1Goal} rep2Goal={metrics.rep2Goal} />
            )}

            <div className="grid grid-cols-1 gap-6 mb-8">
              <MonthlyChart salesType={metrics.salesType} data={metrics.monthlyData} />
            </div>

            <div className="grid grid-cols-1 gap-6 mb-8">
              <StateChart salesType={metrics.salesType} data={metrics.stateData} />
            </div>

            <div className="grid grid-cols-1 gap-6 mb-8">
              <CustomerTrendChart salesType={metrics.salesType} data={metrics.customerTrendData} />
            </div>
            
            <NewGrowth customers={metrics.netNewCustomers} locations={metrics.netNewLocations} />

            <div className="grid grid-cols-1 gap-6 mb-8">
              <CategoryChart salesType={metrics.salesType} data={metrics.categoryData} />
            </div>

            <div className="grid grid-cols-1 gap-6 mb-8">
              <CustomerTable salesType={metrics.salesType} data={metrics.customerData} currentYear={metrics.currentYear} />
            </div>

            {repInfo?.role === 'external' && (
              <div className="mb-8">
                <OrderTracker repId={repInfo?.repId} />
              </div>
            )}

            <DebugUnknownLocations data={metrics.unknownLocations} />
          </>
        )}
      </main>
    </div>
    </>
  );
}
