﻿﻿﻿﻿﻿﻿﻿import { useMemo } from 'react';
import type { PerformanceRecord } from '../types';
import goalsDataRaw from '../data/goals.json';

type GoalsJson = {
  rep1?: Record<string, { baseTarget: number, newBizPad: number, totalTarget: number, monthlyTargets: number[], customers: Record<string, { name: string, target: number, monthlyTargets: number[] }> }>;
  rep2?: Record<string, { baseTarget: number, newBizPad: number, totalTarget: number, monthlyTargets: number[], locations: Record<string, { state: string, city: string, target: number, monthlyTargets: number[] }> }>;
};

const goalsData = goalsDataRaw as unknown as GoalsJson;

export interface FilterState {
  year?: number | string | null;
  rep?: string;
  salesperson?: string;
  months?: (number | string)[];
  states?: string[];
  cities?: string[];
  customers?: string[];
  salesType?: 'Invoiced' | 'Booked';
}

export function useDashboardMetrics(data: PerformanceRecord[], filters: FilterState = {}) {
  return useMemo(() => {
    // 1. Fallback State
    if (!data || data.length === 0) {
      return {
        currentYear: 0, maxMonth: 12, salesType: 'Invoiced' as const,
        kpis: {
          ytdSales: { cy: 0, prev: 0, delta: 0 },
          ytdQty: { cy: 0, prev: 0, delta: 0 },
          mtdSales: { cy: 0, prev: 0, delta: 0 },
          monthYoySales: { cy: 0, prev: 0, delta: 0 },
          momSales: { cy: 0, prev: 0, delta: 0 },
        },
        rep1Goal: { target: 0, current: 0, monthTarget: 0, monthCurrent: 0, name: 'All Ship-To Rep 1s', items: [], monthlyTrend: [] },
        rep2Goal: { target: 0, current: 0, monthTarget: 0, monthCurrent: 0, name: 'All Ship-To Rep 2s', items: [], stateItems: [], monthlyTrend: [] },
        categoryData: [], stateData: [], monthlyData: [], customerData: {},
        netNewCustomers: [], netNewLocations: [], customerTrendData: [], unknownLocations: []
      };
    }

    // 2. Safely Parse Global Variables
    const maxYear = Math.max(...data.map(d => Number(d.Year)));
    let currentYear = maxYear;
    if (filters.year && filters.year !== 'ALL') currentYear = Number(filters.year);
    const py = currentYear - 1;
    const salesType = filters.salesType || 'Invoiced';

    const validMonths = (filters.months || []).map(Number).filter(n => !isNaN(n));
    const hasMonthFilter = validMonths.length > 0;

    // 3. Base Filter (Ignores Month Filter for YTD Calculations)
    const custNumToName: Record<string, string> = {};
    data.forEach(d => {
      if (d.Customer_Number && d.Customer_Name) custNumToName[d.Customer_Number] = d.Customer_Name;
    });

    const baseData = data.filter(d => {
      const custNum = d.Customer_Number || 'Unknown';
      const primaryName = custNumToName[custNum] || d.Customer_Name || 'Unknown Customer';
      const custKey = `${primaryName} (#${custNum})`;
      
      if (filters.rep && d.REP_1 !== filters.rep) return false;
      if (filters.salesperson && (d as any).Salesperson !== filters.salesperson) return false;
      if (filters.states?.length && !filters.states.includes(d.State || '')) return false;
      if (filters.cities?.length && !filters.cities.includes(d.City || '')) return false;
      if (filters.customers?.length && !filters.customers.includes(custKey)) return false;
      return true;
    });

    // 4. Chart Data (Strictly applies Month Filter)
    const chartData = baseData.filter(d => {
      if (hasMonthFilter && !validMonths.includes(Number(d.Month))) return false;
      return true;
    });

    // 5 & 6. Calculate KPIs (YTD, Monthly, YoY, MoM)
    let cySalesYtd = 0, pySalesYtd = 0, cyQtyYtd = 0, pyQtyYtd = 0;
    let targetMonthSales = 0, prevMonthSales = 0, sameMonthLastYearSales = 0;

    const customerTrendMap: Record<string, { cy: number, py: number, cm: number, pm: number }> = {};

    const cyRecords = baseData.filter(d => {
      if (Number(d.Year) !== currentYear) return false;
      const sales = salesType === 'Invoiced' ? (d.Invoiced_Sales || 0) : (d.Booked_Sales || 0);
      const qty = salesType === 'Invoiced' ? (d.Invoiced_Qty || 0) : (d.Booked_Qty || 0);
      return sales !== 0 || qty !== 0; // Only anchor to months with actual data
    });
    const maxMonth = cyRecords.length > 0 ? Math.max(...cyRecords.map(d => Number(d.Month))) : 12;

    const targetMonths = hasMonthFilter ? validMonths : [maxMonth];
    const latestSelectedMonth = hasMonthFilter ? Math.max(...validMonths) : maxMonth;

    const prevMonths = targetMonths.map(m => {
      if (m === 1) return { year: py, month: 12 };
      return { year: currentYear, month: m - 1 };
    });

    baseData.forEach(row => {
      const sales = salesType === 'Invoiced' ? (row.Invoiced_Sales || 0) : (row.Booked_Sales || 0);
      const qty = salesType === 'Invoiced' ? (row.Invoiced_Qty || 0) : (row.Booked_Qty || 0);
      const rowMonth = Number(row.Month);
      const rowYear = Number(row.Year);

      const custNum = row.Customer_Number || 'Unknown';
      const primaryName = custNumToName[custNum] || row.Customer_Name || 'Unknown Customer';
      const custKey = `${primaryName} (#${custNum})`;

      if (!customerTrendMap[custKey]) {
        customerTrendMap[custKey] = { cy: 0, py: 0, cm: 0, pm: 0 };
      }

      // YTD Sales and Units (up to the latest selected month, or maxMonth if ALL)
      if (rowMonth <= latestSelectedMonth) {
        if (rowYear === currentYear) {
          cySalesYtd += sales;
          cyQtyYtd += qty;
          customerTrendMap[custKey].cy += sales;
        } else if (rowYear === py) {
          pySalesYtd += sales;
          pyQtyYtd += qty;
          customerTrendMap[custKey].py += sales;
        }
      }

      // Monthly / Selected Months Sales & YoY
      if (targetMonths.includes(rowMonth)) {
        if (rowYear === currentYear) {
          targetMonthSales += sales;
          customerTrendMap[custKey].cm += sales;
        }
        if (rowYear === py) sameMonthLastYearSales += sales;
      }

      // MoM (Previous Month(s) Sales)
      const isPrev = prevMonths.some(p => p.year === rowYear && p.month === rowMonth);
      if (isPrev) {
        prevMonthSales += sales;
        customerTrendMap[custKey].pm += sales;
      }
    });

    const customerTrendData = Object.entries(customerTrendMap).map(([name, stats]) => ({
      name,
      ...stats
    }));

    // 7. Aggregations for Charts & Tables (Using chartData)
    const categoryMap: Record<string, number> = {};
    const stateMap: Record<string, { cy: number, py: number, cities: Record<string, { cy: number, py: number }> }> = {};
    const monthlyMap: Record<number, { pySales: number, cySales: number }> = {};
    for (let i = 1; i <= 12; i++) monthlyMap[i] = { pySales: 0, cySales: 0 };
    
    const customerStats: Record<string, { cy: number, py: number, monthlySales: number[] }> = {};
    const locationStats: Record<string, { cy: number, py: number, city: string, state: string }> = {};
    const locationCyCustomers: Record<string, Record<string, number>> = {};

    // Customer Hierarchy Drill-down
    type CustomerHierarchy = Record<string, Record<string, Record<string, { cySales: number; cyQty: number; pySales: number; pyQty: number }>>>;
    const customerData: CustomerHierarchy = {};

    chartData.forEach(row => {
      const sales = salesType === 'Invoiced' ? (row.Invoiced_Sales || 0) : (row.Booked_Sales || 0);
      const qty = salesType === 'Invoiced' ? (row.Invoiced_Qty || 0) : (row.Booked_Qty || 0);
      const cat = row.Category || 'Unknown';
      const state = row.State || 'Unknown';
      const city = row.City || 'Unknown City';
      const rowMonth = Number(row.Month);
      const rowYear = Number(row.Year);

      const custNum = row.Customer_Number || 'Unknown';
      const primaryName = custNumToName[custNum] || row.Customer_Name || 'Unknown Customer';
      const custKey = `${primaryName} (#${custNum})`;
      const growthLocKey = `${state}-${city}`;

      if (!customerStats[custKey]) customerStats[custKey] = { cy: 0, py: 0, monthlySales: new Array(12).fill(0) };
      if (!locationStats[growthLocKey]) locationStats[growthLocKey] = { cy: 0, py: 0, city, state };

      // Populate Drill-down Table structure for both years
      const cityKey = `${primaryName}: ${city}`;
      if (!customerData[custKey]) customerData[custKey] = {};
      if (!customerData[custKey][state]) customerData[custKey][state] = {};
      if (!customerData[custKey][state][cityKey]) customerData[custKey][state][cityKey] = { cySales: 0, cyQty: 0, pySales: 0, pyQty: 0 };

      if (rowYear === currentYear) {
        categoryMap[cat] = (categoryMap[cat] || 0) + sales;
        customerStats[custKey].cy += sales;
        
        if (rowMonth >= 1 && rowMonth <= 12) {
          customerStats[custKey].monthlySales[rowMonth - 1] += sales;
        }
        locationStats[growthLocKey].cy += sales;
        
        if (!stateMap[state]) stateMap[state] = { cy: 0, py: 0, cities: {} };
        if (!stateMap[state].cities[city]) stateMap[state].cities[city] = { cy: 0, py: 0 };
        stateMap[state].cy += sales;
        stateMap[state].cities[city].cy += sales;

        if (!locationCyCustomers[growthLocKey]) locationCyCustomers[growthLocKey] = {};
        locationCyCustomers[growthLocKey][custKey] = (locationCyCustomers[growthLocKey][custKey] || 0) + sales;

        if (rowMonth >= 1 && rowMonth <= 12) monthlyMap[rowMonth].cySales += sales;

        customerData[custKey][state][cityKey].cySales += sales;
        customerData[custKey][state][cityKey].cyQty += qty;

      } else if (rowYear === py) {
        // Restrict PY accumulations to an apples-to-apples timeframe
        if (rowMonth <= latestSelectedMonth) {
          customerData[custKey][state][cityKey].pySales += sales;
          customerData[custKey][state][cityKey].pyQty += qty;

          customerStats[custKey].py += sales;
          locationStats[growthLocKey].py += sales;
          
          if (!stateMap[state]) stateMap[state] = { cy: 0, py: 0, cities: {} };
          if (!stateMap[state].cities[city]) stateMap[state].cities[city] = { cy: 0, py: 0 };
          stateMap[state].py += sales;
          stateMap[state].cities[city].py += sales;
        }
        
        if (rowMonth >= 1 && rowMonth <= 12) monthlyMap[rowMonth].pySales += sales;
      }
    });

    // 8. Deltas & Formatting
    const calcDelta = (cy: number, py: number) => py !== 0 ? ((cy - py) / py) * 100 : (cy > 0 ? 100 : 0);

    // Categories with < 3% grouped to "Other"
    const totalCategorySales = Object.values(categoryMap).reduce((sum, val) => sum + val, 0);
    const threePercentThreshold = totalCategorySales * 0.03;
    let otherValue = 0;
    const categoryData: { name: string, value: number }[] = [];
    Object.keys(categoryMap).forEach(name => {
      if (categoryMap[name] < threePercentThreshold) {
        otherValue += categoryMap[name];
      } else {
        categoryData.push({ name, value: categoryMap[name] });
      }
    });
    if (otherValue > 0) categoryData.push({ name: 'Other Categories', value: otherValue });
    categoryData.sort((a, b) => b.value - a.value);

    // Trends & Growth Arrays
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const revenueTrend = Object.keys(monthlyMap).map(m => {
      const monthNum = parseInt(m, 10);
      return { month: monthNames[monthNum - 1], monthNum, pySales: monthlyMap[monthNum].pySales, cySales: monthlyMap[monthNum].cySales };
    }).sort((a, b) => a.monthNum - b.monthNum);

    const netNewCustomers = Object.keys(customerStats)
      .filter(c => customerStats[c].cy > 0 && customerStats[c].py === 0)
      .map(c => ({ name: c, cySales: customerStats[c].cy, monthlySales: customerStats[c].monthlySales }))
      .sort((a, b) => b.cySales - a.cySales);

    const netNewLocations = Object.keys(locationStats)
      .filter(l => locationStats[l].cy > 0 && locationStats[l].py === 0)
      .map(l => ({ 
        name: `${locationStats[l].city}, ${locationStats[l].state}`, 
        cySales: locationStats[l].cy,
        customers: Object.keys(locationCyCustomers[l] || {}).map(c => ({ name: c, sales: locationCyCustomers[l][c] }))
      }))
      .sort((a, b) => b.cySales - a.cySales);

    // 9. Calculate Granular YTD Goals vs Actuals
    let target1 = 0;
    let target2 = 0;
    let monthTarget1 = 0;
    let monthTarget2 = 0;
    
    const rep1MonthlyTrend = Array.from({ length: 12 }, (_, i) => ({ month: monthNames[i], target: 0, current: 0 }));
    const rep2MonthlyTrend = Array.from({ length: 12 }, (_, i) => ({ month: monthNames[i], target: 0, current: 0 }));

    const rep1ItemsMap: Record<string, { name: string, current: number, target: number }> = {};
    const rep2ItemsMap: Record<string, { name: string, current: number, target: number }> = {};
    const rep2StateItemsMap: Record<string, { name: string, current: number, target: number }> = {};

    if (goalsData.rep1) {
      const activeRep1Keys = filters.salesperson ? [filters.salesperson] : Object.keys(goalsData.rep1);
      activeRep1Keys.forEach(repId => {
        const repData = goalsData.rep1![repId];
        if (!repData) return;
        target1 += repData.monthlyTargets.slice(0, latestSelectedMonth).reduce((a,b) => a+b, 0);
        monthTarget1 += repData.monthlyTargets[latestSelectedMonth - 1] || 0;
        repData.monthlyTargets.forEach((t, i) => {
          if (i < 12) rep1MonthlyTrend[i].target += t;
        });

        Object.entries(repData.customers || {}).forEach(([custNum, custGoal]) => {
          const ytdTarget = custGoal.monthlyTargets.slice(0, latestSelectedMonth).reduce((a, b) => a + b, 0);
          if (!rep1ItemsMap[custNum]) rep1ItemsMap[custNum] = { name: custGoal.name, current: 0, target: 0 };
          rep1ItemsMap[custNum].target += ytdTarget;
        });
      });
    }

    if (goalsData.rep2) {
      const activeRep2Keys = filters.rep ? [filters.rep] : Object.keys(goalsData.rep2);
      activeRep2Keys.forEach(repId => {
        const repData = goalsData.rep2![repId];
        if (!repData) return;
        target2 += repData.monthlyTargets.slice(0, latestSelectedMonth).reduce((a,b) => a+b, 0);
        monthTarget2 += repData.monthlyTargets[latestSelectedMonth - 1] || 0;
        repData.monthlyTargets.forEach((t, i) => {
          if (i < 12) rep2MonthlyTrend[i].target += t;
        });

        Object.entries(repData.locations || {}).forEach(([locKey, locGoal]) => {
          const ytdTarget = locGoal.monthlyTargets.slice(0, latestSelectedMonth).reduce((a, b) => a + b, 0);
          if (!rep2ItemsMap[locKey]) rep2ItemsMap[locKey] = { name: `${locGoal.city}, ${locGoal.state}`, current: 0, target: 0 };
          rep2ItemsMap[locKey].target += ytdTarget;

          const stateKey = locGoal.state;
          if (!rep2StateItemsMap[stateKey]) rep2StateItemsMap[stateKey] = { name: stateKey, current: 0, target: 0 };
          rep2StateItemsMap[stateKey].target += ytdTarget;
        });
      });
    }

    // Map Actuals to the Granular Items and Monthly Trends
    let monthCurrent1 = 0;
    let monthCurrent2 = 0;

    baseData.forEach(row => {
      if (Number(row.Year) === currentYear) {
        const sales = salesType === 'Invoiced' ? (row.Invoiced_Sales || 0) : (row.Booked_Sales || 0);
        if (sales === 0) return;
        const rowMonth = Number(row.Month);

        // Map to Rep 1 Customers
        if (!filters.salesperson || (row as any).Salesperson === filters.salesperson) {
          if (rowMonth >= 1 && rowMonth <= 12) {
            rep1MonthlyTrend[rowMonth - 1].current += sales;
            if (rowMonth === latestSelectedMonth) monthCurrent1 += sales;
          }
          if (rowMonth <= latestSelectedMonth) {
            const custNum = row.Customer_Number || 'Unknown';
            const name = custNumToName[custNum] || row.Customer_Name || 'Unknown Customer';
            if (!rep1ItemsMap[custNum]) rep1ItemsMap[custNum] = { name, current: 0, target: 0 };
            rep1ItemsMap[custNum].current += sales;
          }
        }

        // Map to Rep 2 Locations
        if (!filters.rep || row.REP_1 === filters.rep) {
          if (rowMonth >= 1 && rowMonth <= 12) {
            rep2MonthlyTrend[rowMonth - 1].current += sales;
            if (rowMonth === latestSelectedMonth) monthCurrent2 += sales;
          }
          if (rowMonth <= latestSelectedMonth) {
            const state = row.State || 'Unknown';
            const city = row.City || 'Unknown City';
            const locKey = `${state}-${city}`;
            if (!rep2ItemsMap[locKey]) rep2ItemsMap[locKey] = { name: `${city}, ${state}`, current: 0, target: 0 };
            rep2ItemsMap[locKey].current += sales;

            if (!rep2StateItemsMap[state]) rep2StateItemsMap[state] = { name: state, current: 0, target: 0 };
            rep2StateItemsMap[state].current += sales;
          }
        }
      }
    });

    // Compute true targeted current YTD logic (solves edge cases if overall cySalesYtd includes unspecified reps)
    const rep1YtdCurrent = rep1MonthlyTrend.slice(0, latestSelectedMonth).reduce((acc, m) => acc + m.current, 0);
    const rep2YtdCurrent = rep2MonthlyTrend.slice(0, latestSelectedMonth).reduce((acc, m) => acc + m.current, 0);

    // Group "no goals" items into an "Others (no goals)" bucket
    let rep1OthersCurrent = 0;
    const rep1Items = [];
    for (const i of Object.values(rep1ItemsMap)) {
      if (i.target > 0) rep1Items.push(i);
      else if (i.current > 0) rep1OthersCurrent += i.current;
    }
    rep1Items.sort((a, b) => b.target - a.target);
    if (rep1OthersCurrent > 0) rep1Items.push({ name: 'Others (no goals)', current: rep1OthersCurrent, target: 0 });

    let rep2OthersCurrent = 0;
    const rep2Items = [];
    for (const i of Object.values(rep2ItemsMap)) {
      if (i.target > 0) rep2Items.push(i);
      else if (i.current > 0) rep2OthersCurrent += i.current;
    }
    rep2Items.sort((a, b) => b.target - a.target);
    if (rep2OthersCurrent > 0) rep2Items.push({ name: 'Others (no goals)', current: rep2OthersCurrent, target: 0 });

    let rep2StateOthersCurrent = 0;
    const rep2StateItems = [];
    for (const i of Object.values(rep2StateItemsMap)) {
      if (i.target > 0) rep2StateItems.push(i);
      else if (i.current > 0) rep2StateOthersCurrent += i.current;
    }
    rep2StateItems.sort((a, b) => b.target - a.target);
    if (rep2StateOthersCurrent > 0) rep2StateItems.push({ name: 'Others (no goals)', current: rep2StateOthersCurrent, target: 0 });

    return {
      currentYear,
      maxMonth,
      salesType,
      kpis: {
        ytdSales: { cy: cySalesYtd, prev: pySalesYtd, delta: calcDelta(cySalesYtd, pySalesYtd) },
        ytdQty: { cy: cyQtyYtd, prev: pyQtyYtd, delta: calcDelta(cyQtyYtd, pyQtyYtd) },
        mtdSales: { cy: targetMonthSales, prev: sameMonthLastYearSales, delta: calcDelta(targetMonthSales, sameMonthLastYearSales) },
        monthYoySales: { cy: targetMonthSales - sameMonthLastYearSales, prev: sameMonthLastYearSales, delta: calcDelta(targetMonthSales, sameMonthLastYearSales) },
        momSales: { cy: targetMonthSales - prevMonthSales, prev: prevMonthSales, delta: calcDelta(targetMonthSales, prevMonthSales) },
      },
      rep1Goal: {
        target: target1,
        current: rep1YtdCurrent,
        monthTarget: monthTarget1,
        monthCurrent: monthCurrent1,
        name: filters.salesperson || 'All Ship-To Rep 1s',
        items: rep1Items,
        monthlyTrend: rep1MonthlyTrend
      },
      rep2Goal: {
        target: target2,
        current: rep2YtdCurrent,
        monthTarget: monthTarget2,
        monthCurrent: monthCurrent2,
        name: filters.rep || 'All Ship-To Rep 2s',
        items: rep2Items,
        stateItems: rep2StateItems,
        monthlyTrend: rep2MonthlyTrend
      },
      categoryData,
      monthlyData: revenueTrend,
      netNewCustomers,
      netNewLocations,
      customerData,
      stateData: Object.keys(stateMap).map(name => ({ 
        state: name, 
        cy: stateMap[name].cy,
        py: stateMap[name].py,
        cities: Object.keys(stateMap[name].cities).map(cityName => ({ name: cityName, ...stateMap[name].cities[cityName] })).sort((a, b) => b.cy - a.cy)
      })).sort((a, b) => b.cy - a.cy),
      customerTrendData,
      unknownLocations: baseData.filter(d => !d.City || !d.State)
    };
  }, [data, filters]);
}