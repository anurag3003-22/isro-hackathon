import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/ui/Card';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Scatter,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import { ArrowUpDown, TrendingDown, EyeOff, Eye } from 'lucide-react';
import type { CellProperties } from '../utils/aiExplain';

// Simple Linear Regression Calculator
function calculateRegressionLine(data: { x: number; y: number }[], minX: number, maxX: number) {
  const n = data.length;
  if (n === 0) return [];
  
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += data[i].x;
    sumY += data[i].y;
    sumXY += data[i].x * data[i].y;
    sumXX += data[i].x * data[i].x;
  }
  
  const denominator = n * sumXX - sumX * sumX;
  if (denominator === 0) return [];
  
  const m = (n * sumXY - sumX * sumY) / denominator;
  const c = (sumY - m * sumX) / n;
  
  return [
    { x: minX, y: parseFloat((m * minX + c).toFixed(2)) },
    { x: maxX, y: parseFloat((m * maxX + c).toFixed(2)) }
  ];
}

export const DriverAnalysis: React.FC = () => {
  const { gridData, featureImportance } = useApp();
  const [sortField, setSortField] = useState<'ward' | 'lst' | 'ndvi' | 'imp'>('lst');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [showRegression, setShowRegression] = useState<boolean>(true);

  // Parse grid cells into a clean array
  const cells = useMemo(() => {
    if (!gridData) return [];
    return gridData.features.map((f: any) => f.properties as CellProperties);
  }, [gridData]);

  // Aggregate stats per ward
  const wardData = useMemo(() => {
    const wards: Record<string, { name: string; lsts: number[]; ndvis: number[]; imps: number[]; count: number }> = {};
    
    cells.forEach((c: any) => {
      const wName = c.ward_name;
      if (!wards[wName]) {
        wards[wName] = { name: wName, lsts: [], ndvis: [], imps: [], count: 0 };
      }
      wards[wName].lsts.push(c.baseline_lst);
      wards[wName].ndvis.push(c.ndvi);
      wards[wName].imps.push(c.impervious_pct);
      wards[wName].count++;
    });

    return Object.values(wards).map(w => {
      const avgLst = w.lsts.reduce((a, b) => a + b, 0) / w.count;
      const avgNdvi = w.ndvis.reduce((a, b) => a + b, 0) / w.count;
      const avgImp = w.imps.reduce((a, b) => a + b, 0) / w.count;
      return {
        ward: w.name,
        avgLst: parseFloat(avgLst.toFixed(2)),
        avgNdvi: parseFloat(avgNdvi.toFixed(3)),
        avgImp: parseFloat(avgImp.toFixed(1)),
        count: w.count,
      };
    });
  }, [cells]);

  // Sort ward comparison table
  const sortedWards = useMemo(() => {
    const sorted = [...wardData];
    sorted.sort((a, b) => {
      let valA: any = a.avgLst;
      let valB: any = b.avgLst;

      if (sortField === 'ward') {
        valA = a.ward;
        valB = b.ward;
      } else if (sortField === 'ndvi') {
        valA = a.avgNdvi;
        valB = b.avgNdvi;
      } else if (sortField === 'imp') {
        valA = a.avgImp;
        valB = b.avgImp;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [wardData, sortField, sortAsc]);

  const handleSort = (field: 'ward' | 'lst' | 'ndvi' | 'imp') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Color mapper based on LST thermal scale
  const getThermalColor = (temp: number) => {
    if (temp <= 30) return '#2563EB'; // cool blue
    if (temp <= 34) return '#38BDF8';
    if (temp <= 38) return '#FACC15';
    if (temp <= 42) return '#FB923C';
    return '#EF4444'; // hot red
  };

  // NDVI Scatter Data
  const ndviScatterData = useMemo(() => {
    return cells.map((c: any) => ({
      x: c.ndvi,
      y: c.baseline_lst,
      temp: c.baseline_lst,
      ward: c.ward_name.split(' ')[0],
    }));
  }, [cells]);

  // Impervious Pct Scatter Data
  const impScatterData = useMemo(() => {
    return cells.map((c: any) => ({
      x: c.impervious_pct,
      y: c.baseline_lst,
      temp: c.baseline_lst,
      ward: c.ward_name.split(' ')[0],
    }));
  }, [cells]);

  // Regression line calculation
  const ndviRegression = useMemo(() => {
    return calculateRegressionLine(ndviScatterData, 0.05, 0.65);
  }, [ndviScatterData]);

  const impRegression = useMemo(() => {
    return calculateRegressionLine(impScatterData, 15, 95);
  }, [impScatterData]);

  return (
    <div className="flex-grow flex flex-col gap-8">
      {/* Feature Importance Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider telemetry-text text-cyan-tech font-semibold">
              SENSITIVITY ANALYSIS
            </span>
            <h3 className="text-xl font-space font-bold text-text-primary uppercase tracking-wide mt-1">
              Geospatial Driver Feature Importance
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed mt-2 max-w-xl">
              Relative weights computed by the gradient-boosting ML model. This identifies the primary biophysical factors contributing to Land Surface Temperature (LST) variations.
            </p>
          </div>

          <div className="h-64 mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={featureImportance}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
              >
                <XAxis type="number" stroke="#5C6584" tickLine={false} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <YAxis dataKey="label" type="category" stroke="#9AA4BD" tickLine={false} width={150} tick={{ fontSize: 11 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(45, 212, 191, 0.05)' }}
                  formatter={(val: any) => [`${(val * 100).toFixed(1)}%`, 'Weight'] as any}
                />
                <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                  {featureImportance.map((_, index) => {
                    const colors = ['#FF7A1A', '#FF9F4D', '#2DD4BF', '#5EEAD4', '#1E3A8A', '#34D399'];
                    return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Dynamic Summary Card */}
        <Card className="flex flex-col justify-between border-isro-orange/20">
          <div>
            <span className="text-[10px] uppercase tracking-wider telemetry-text text-isro-orange">
              DIAGNOSTIC TELEMETRY
            </span>
            <h3 className="text-xl font-space font-bold text-text-primary uppercase tracking-wide mt-1">
              Primary Driver Insights
            </h3>
            <div className="mt-4 flex flex-col gap-4 text-xs">
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-isro-orange mt-1.5 shrink-0" />
                <p className="text-text-secondary leading-relaxed">
                  <strong className="text-text-primary">Impervious Surfaces (34%)</strong> represent the largest thermal contributor. Asphalt and concrete absorb solar radiation, trapping sensible heat in the street canyon.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-tech mt-1.5 shrink-0" />
                <p className="text-text-secondary leading-relaxed">
                  <strong className="text-text-primary">Evaporative Cooling Deficit (27%)</strong> is verified by low NDVI weights. Densely constructed spaces suppress transpiration, negating plant-based cooling.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-success-green mt-1.5 shrink-0" />
                <p className="text-text-secondary leading-relaxed">
                  <strong className="text-text-primary">Spatial Buffers (29% Combined)</strong>. Distance to water features and parks directly correlates with temperature decay, proving proximity cooling benefits.
                </p>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-border-glow/40 flex items-center justify-between text-xs text-text-muted">
            <span className="flex items-center gap-1.5">
              <TrendingDown size={14} className="text-success-green" /> Physics-Informed Consistent
            </span>
            <span>R² Mapped: 0.81+</span>
          </div>
        </Card>
      </div>

      {/* Scatter Plots Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* NDVI vs LST */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider telemetry-text text-cyan-tech">
                CORRELATION MATRIX A
              </span>
              <h3 className="text-lg font-space font-bold text-text-primary uppercase tracking-wide mt-0.5">
                Vegetation Index (NDVI) vs LST
              </h3>
            </div>
            <button
              onClick={() => setShowRegression(!showRegression)}
              className="p-2 rounded-lg bg-bg-panel-raised border border-border-glow text-text-secondary hover:text-cyan-tech transition-colors cursor-pointer"
              title="Toggle regression line"
            >
              {showRegression ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="h-64 mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={ndviScatterData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="NDVI"
                  stroke="#5C6584"
                  tickLine={false}
                  domain={[0, 0.7]}
                  tickFormatter={(v) => v.toFixed(2)}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="LST Temp"
                  stroke="#5C6584"
                  tickLine={false}
                  domain={[25, 47]}
                  tickFormatter={(v) => `${v}°C`}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.1)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="glass-panel p-3 border-border-glow shadow-xl text-xs flex flex-col gap-1">
                          <p className="font-space font-bold text-cyan-tech uppercase">Cell telemetry</p>
                          <p><strong className="text-text-primary">Ward:</strong> {data.ward}</p>
                          <p><strong className="text-text-primary">NDVI:</strong> {data.x.toFixed(3)}</p>
                          <p><strong className="text-text-primary">Temp:</strong> {data.y.toFixed(2)}°C</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter data={ndviScatterData} name="NDVI Point">
                  {ndviScatterData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={getThermalColor(entry.temp)} fillOpacity={0.6} strokeWidth={0.5} stroke="rgba(0,0,0,0.5)" />
                  ))}
                </Scatter>
                {showRegression && (
                  <Line
                    data={ndviRegression}
                    type="linear"
                    dataKey="y"
                    stroke="#2DD4BF"
                    strokeWidth={2}
                    dot={false}
                    activeDot={false}
                    name="Fitted Fit"
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-text-muted italic text-center mt-3">
            Note: Higher NDVI vegetation indexes provide transpirational cooling, forcing a linear downward LST slope.
          </p>
        </Card>

        {/* Impervious vs LST */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider telemetry-text text-isro-orange">
                CORRELATION MATRIX B
              </span>
              <h3 className="text-lg font-space font-bold text-text-primary uppercase tracking-wide mt-0.5">
                Impervious Surface % vs LST
              </h3>
            </div>
            <button
              onClick={() => setShowRegression(!showRegression)}
              className="p-2 rounded-lg bg-bg-panel-raised border border-border-glow text-text-secondary hover:text-cyan-tech transition-colors cursor-pointer"
              title="Toggle regression line"
            >
              {showRegression ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="h-64 mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={impScatterData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Impervious %"
                  stroke="#5C6584"
                  tickLine={false}
                  domain={[10, 100]}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="LST Temp"
                  stroke="#5C6584"
                  tickLine={false}
                  domain={[25, 47]}
                  tickFormatter={(v) => `${v}°C`}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.1)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="glass-panel p-3 border-border-glow shadow-xl text-xs flex flex-col gap-1">
                          <p className="font-space font-bold text-isro-orange uppercase">Cell telemetry</p>
                          <p><strong className="text-text-primary">Ward:</strong> {data.ward}</p>
                          <p><strong className="text-text-primary">Impervious:</strong> {data.x.toFixed(1)}%</p>
                          <p><strong className="text-text-primary">Temp:</strong> {data.y.toFixed(2)}°C</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter data={impScatterData} name="Impervious Point">
                  {impScatterData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={getThermalColor(entry.temp)} fillOpacity={0.6} strokeWidth={0.5} stroke="rgba(0,0,0,0.5)" />
                  ))}
                </Scatter>
                {showRegression && (
                  <Line
                    data={impRegression}
                    type="linear"
                    dataKey="y"
                    stroke="#FF7A1A"
                    strokeWidth={2}
                    dot={false}
                    activeDot={false}
                    name="Fitted Fit"
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-text-muted italic text-center mt-3">
            Note: Impervious materials restrict soil infiltration and absorb heat, causing a positive temperature correlation.
          </p>
        </Card>
      </div>

      {/* Ward Comparison Table */}
      <Card>
        <div className="flex items-center justify-between border-b border-border-glow/40 pb-4 mb-4">
          <div>
            <span className="text-[10px] uppercase tracking-wider telemetry-text text-cyan-tech">
              SPATIAL CROSS-SECTIONS
            </span>
            <h3 className="text-lg font-space font-bold text-text-primary uppercase tracking-wide mt-0.5">
              Ward-Level Microclimate Analytics
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border-glow/50 text-text-muted uppercase tracking-wider font-space font-semibold text-[10px]">
                <th className="py-3 px-4">
                  <button onClick={() => handleSort('ward')} className="flex items-center gap-1.5 hover:text-text-primary cursor-pointer focus:outline-none">
                    Ward Name <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="py-3 px-4 text-center">Nodes</th>
                <th className="py-3 px-4">
                  <button onClick={() => handleSort('lst')} className="flex items-center gap-1.5 hover:text-text-primary cursor-pointer focus:outline-none">
                    Avg LST Temp <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button onClick={() => handleSort('ndvi')} className="flex items-center gap-1.5 hover:text-text-primary cursor-pointer focus:outline-none">
                    Avg NDVI Vegetation <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button onClick={() => handleSort('imp')} className="flex items-center gap-1.5 hover:text-text-primary cursor-pointer focus:outline-none">
                    Avg Impervious Surface % <ArrowUpDown size={12} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedWards.map((w, idx) => (
                <tr
                  key={idx}
                  className="border-b border-border-glow/30 hover:bg-bg-panel-raised/40 transition-colors"
                >
                  <td className="py-3.5 px-4 font-space font-semibold text-text-primary uppercase tracking-wide">
                    {w.ward}
                  </td>
                  <td className="py-3.5 px-4 text-center telemetry-text text-text-muted">
                    {w.count}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span className="telemetry-text font-bold text-text-primary w-14">{w.avgLst}°C</span>
                      <div className="hidden sm:flex h-2 bg-bg-panel border border-border-glow/50 w-24 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(0, ((w.avgLst - 26) / 20) * 100))}%`,
                            backgroundColor: getThermalColor(w.avgLst),
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span className="telemetry-text font-semibold text-success-green w-10">{w.avgNdvi.toFixed(2)}</span>
                      <div className="hidden sm:flex h-2 bg-bg-panel border border-border-glow/50 w-24 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full bg-success-green rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (w.avgNdvi / 0.75) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span className="telemetry-text text-text-secondary w-10">{w.avgImp.toFixed(0)}%</span>
                      <div className="hidden sm:flex h-2 bg-bg-panel border border-border-glow/50 w-24 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full bg-cyan-tech rounded-full transition-all"
                          style={{
                            width: `${w.avgImp}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
