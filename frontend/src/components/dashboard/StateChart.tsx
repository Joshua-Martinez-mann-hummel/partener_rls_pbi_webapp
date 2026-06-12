import { useState, useMemo } from 'react';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { scaleLinear } from 'd3-scale';
import { formatCurrency } from '../../utils/formatters';
import { X } from 'lucide-react';

interface StateChartProps {
  salesType: 'Invoiced' | 'Booked';
  data: { state: string; cy: number; py: number; cities: { name: string; cy: number; py: number }[] }[];
}

const geoUrl = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

const nameToAbbr: Record<string, string> = {
  'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA',
  'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'Florida': 'FL', 'Georgia': 'GA',
  'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
  'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
  'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS',
  'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC',
  'North Dakota': 'ND', 'Ohio': 'OH', 'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA',
  'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN',
  'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT', 'Virginia': 'VA', 'Washington': 'WA',
  'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY', 'District of Columbia': 'DC',
  'Puerto Rico': 'PR'
};

const abbrToName = Object.entries(nameToAbbr).reduce((acc, [name, abbr]) => {
  acc[abbr] = name;
  return acc;
}, {} as Record<string, string>);

export function StateChart({ salesType, data }: StateChartProps) {
  const [tooltip, setTooltip] = useState<{
    show: boolean;
    stateName: string;
    cy: number;
    py: number;
    x: number;
    y: number;
  } | null>(null);
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);

  const selectedStateData = useMemo(() => {
    if (!selectedStateId) return null;
    return data.find(d => d.state === selectedStateId) || null;
  }, [data, selectedStateId]);

  const maxSales = useMemo(() => Math.max(...data.map(d => d.cy), 0), [data]);

  // Color scale: from a very light green/gray to the dark MH Green
  const colorScale = useMemo(() => {
    return scaleLinear<string>()
      .domain([0, maxSales || 1])
      .range(["#f0fdf4", "#00823c"]);
  }, [maxSales]);

  const stateDataMap = useMemo(() => {
    const map: Record<string, { cy: number, py: number }> = {};
    data.forEach(d => { map[d.state] = { cy: d.cy, py: d.py }; });
    return map;
  }, [data]);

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
    <div id="state-chart-container" className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 relative">
      <h3 className="text-lg font-semibold text-mh-charcoal mb-2">
        PY vs CY {salesType} Sales by State (Click to drill down)
      </h3>
      
      <div className="flex flex-col lg:flex-row gap-6 items-start mt-4">
        <div className={`w-full ${selectedStateData ? 'lg:w-2/3' : ''} flex items-center justify-center transition-all duration-300`}>
          {data.length > 0 ? (
            <ComposableMap projection="geoAlbersUsa" style={{ width: "100%", maxHeight: "400px" }}>
              <Geographies geography={geoUrl}>
                {({ geographies }) =>
                  geographies.map(geo => {
                    const abbr = nameToAbbr[geo.properties.name];
                    const d = abbr ? stateDataMap[abbr] : undefined;
                    const fillColor = d && d.cy > 0 ? colorScale(d.cy) : "#f9fafb"; // Light gray if 0
                    const isSelected = selectedStateId === abbr;

                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={fillColor}
                        stroke={isSelected ? "#ffb81c" : "#d1d5db"}
                        strokeWidth={isSelected ? 2 : 0.5}
                        onClick={() => {
                          if (d && (d.cy > 0 || d.py > 0)) {
                            setSelectedStateId(selectedStateId === abbr ? null : abbr);
                          }
                        }}
                        style={{
                          default: { outline: "none", transition: "all 250ms" },
                          hover: { fill: "#ffb81c", outline: "none", cursor: d && (d.cy > 0 || d.py > 0) ? "pointer" : "default", transition: "all 250ms" }, // MH Yellow on hover
                          pressed: { outline: "none" }
                        }}
                      onMouseEnter={(e) => {
                        setTooltip({
                          show: true, stateName: geo.properties.name,
                          cy: d?.cy || 0, py: d?.py || 0,
                          x: e.clientX, y: e.clientY
                        });
                      }}
                      onMouseMove={(e) => setTooltip(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null)}
                      onMouseLeave={() => setTooltip(null)}
                      />
                    );
                  })
                }
              </Geographies>
            </ComposableMap>
          ) : (
            <div className="h-[300px] w-full flex items-center justify-center text-gray-400">
              No state data available
            </div>
          )}
        </div>

        {selectedStateData && (
          <div className="w-full lg:w-1/3 bg-gray-50 border border-gray-200 rounded-lg shadow-sm overflow-hidden flex flex-col h-[400px] animate-in slide-in-from-right-4 fade-in duration-300">
            <div className="p-4 bg-white border-b border-gray-200 flex justify-between items-center sticky top-0 shadow-sm z-10">
              <h4 className="font-bold text-mh-charcoal text-lg">{abbrToName[selectedStateData.state] || selectedStateData.state} Cities</h4>
              <button onClick={() => setSelectedStateId(null)} className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-0 flex-1">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-100 text-gray-500 sticky top-0 shadow-sm z-10">
                  <tr>
                    <th className="px-4 py-3 font-medium border-b border-gray-200">City</th>
                    <th className="px-4 py-3 font-medium text-right border-b border-gray-200">PY Sales</th>
                    <th className="px-4 py-3 font-medium text-right border-b border-gray-200">CY Sales</th>
                    <th className="px-4 py-3 font-medium text-right border-b border-gray-200">YoY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                   {selectedStateData.cities.map(city => (
                      <tr key={city.name} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-700 font-medium truncate max-w-[120px]" title={city.name}>{city.name}</td>
                        <td className="px-4 py-3 text-right text-gray-500">{formatCurrency(city.py)}</td>
                        <td className="px-4 py-3 text-right font-bold text-mh-green">{formatCurrency(city.cy)}</td>
                        <td className="px-4 py-3 text-right">{renderDelta(calcDelta(city.cy, city.py))}</td>
                      </tr>
                   ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {tooltip && tooltip.show && (
        <div
          className="fixed z-50 bg-white border-2 border-mh-green p-3 rounded-lg shadow-lg min-w-[180px] pointer-events-none transform -translate-x-1/2 -translate-y-full"
          style={{ top: tooltip.y - 15, left: tooltip.x }}
        >
          <p className="text-mh-charcoal font-bold mb-2 border-b border-gray-100 pb-1">{tooltip.stateName}</p>
          <div className="flex justify-between items-center text-sm py-0.5"><span className="font-medium text-gray-500 mr-4">CY Sales:</span><span className="font-bold text-mh-charcoal">{formatCurrency(tooltip.cy)}</span></div>
          <div className="flex justify-between items-center text-sm py-0.5"><span className="font-medium text-gray-500 mr-4">PY Sales:</span><span className="font-bold text-gray-500">{formatCurrency(tooltip.py)}</span></div>
          <div className="flex justify-between items-center text-sm pt-1 mt-1 border-t border-gray-50">
            <span className="font-medium text-gray-500 mr-4">YoY Growth:</span>
            <span className={`font-bold ${calcDelta(tooltip.cy, tooltip.py) > 0 ? 'text-green-600' : calcDelta(tooltip.cy, tooltip.py) < 0 ? 'text-red-600' : 'text-gray-500'}`}>
              {calcDelta(tooltip.cy, tooltip.py) > 0 ? '+' : ''}{calcDelta(tooltip.cy, tooltip.py).toFixed(1)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
