const fs = require('fs');
const path = 'frontend/src/hooks/useDashboardMetrics.ts';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /export interface FilterState \{[\s\S]*?\}/,
  \export interface FilterState {
  year?: number | null;
  months?: number[];
  states?: string[];
  customers?: string[];
}\
);

code = code.replace(
  /return \{[\s\S]*?revenueTrend: \[\], netNewCustomers: \[\], netNewLocations: \[\]\n\s*\};/,
  \eturn {
        currentYear: 0,
        maxMonth: 12,
        kpis: {
          cyInvoiced: 0, pyInvoiced: 0, cyBooked: 0, pyBooked: 0,
          yoyInvoicedChange: 0, momInvoicedChange: 0,
          cyInvoicedQty: 0, pyInvoicedQty: 0, cyBookedQty: 0, pyBookedQty: 0,
        },
        categoryData: [], locationData: [], stateData: [], monthlyData: [], customerData: {},
        revenueTrend: [], netNewCustomers: [], netNewLocations: [],
        debugCategoryCount: 0
      };\
);

code = code.replace(
  /const filteredData = data\.filter\(d => \{[\s\S]*?return true;\n\s*\}\);/,
  \const filteredData = data.filter(d => {
      if (filters.states && filters.states.length > 0 && !filters.states.includes(d.State)) return false;
      const custName = d.Customer_Name || 'Unknown Customer';
      if (filters.customers && filters.customers.length > 0 && !filters.customers.includes(custName) && !filters.customers.includes(d.Customer_Name)) return false;
      if (filters.months && filters.months.length > 0 && !filters.months.includes(d.Month)) return false;
      return true;
    });\
);

code = code.replace(
  /const cyRecords = filteredData\.filter\(d => d\.Year === currentYear\);\n\s*const latestMonth = cyRecords\.length > 0 \? Math\.max\(\.\.\.cyRecords\.map\(d => d\.Month\)\) : 1;/,
  \const cyRecords = filteredData.filter(d => d.Year === currentYear);
    const maxMonth = cyRecords.length > 0 ? Math.max(...cyRecords.map(d => d.Month)) : 12;
    const latestMonth = cyRecords.length > 0 ? maxMonth : 1;\
);

code = code.replace(
  /\} else if \(row\.Year === py\) \{\n\s*pyInvoiced \+= invSales;\n\s*pyBooked \+= bkSales;\n\s*pyInvoicedQty \+= invQty;\n\s*pyBookedQty \+= bkQty;/,
  \} else if (row.Year === py) {
        if (month <= maxMonth) {
          pyInvoiced += invSales;
          pyBooked += bkSales;
          pyInvoicedQty += invQty;
          pyBookedQty += bkQty;
        }\
);

code = code.replace(
  /const categoryData = Object\.keys\(categoryMap\)\.map\(name => \(\{ name, value: categoryMap\[name\] \}\)\)\.sort\(\(a, b\) => b\.value - a\.value\);/,
  \let categoryData = Object.keys(categoryMap).map(name => ({ name, value: categoryMap[name] })).sort((a, b) => b.value - a.value);
    const threePercentThreshold = cyInvoiced * 0.03;
    let otherValue = 0;
    const consolidatedCategories = [];
    for (const cat of categoryData) {
      if (cat.value < threePercentThreshold) {
        otherValue += cat.value;
      } else {
        consolidatedCategories.push(cat);
      }
    }
    if (otherValue > 0) {
      consolidatedCategories.push({ name: 'Other Categories', value: otherValue });
    }
    categoryData = consolidatedCategories.sort((a, b) => b.value - a.value);
    const debugCategoryCount = categoryData.length;\
);

code = code.replace(
  /return \{\n\s*currentYear,\n\s*kpis: \{[\s\S]*?netNewLocations\n\s*\};/,
  \eturn {
      currentYear,
      maxMonth,
      kpis: {
        cyInvoiced, pyInvoiced, cyBooked, pyBooked,
        yoyInvoicedChange, momInvoicedChange,
        cyInvoicedQty, pyInvoicedQty, cyBookedQty, pyBookedQty
      },
      categoryData, locationData, stateData, monthlyData: revenueTrend, customerData,
      revenueTrend, netNewCustomers, netNewLocations, debugCategoryCount
    };\
);

fs.writeFileSync(path, code);
