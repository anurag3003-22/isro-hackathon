import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { FileText, CheckCircle2, TreePine, Flame, TrendingDown } from 'lucide-react';
import type { CellProperties } from '../utils/aiExplain';

export const CitySummary: React.FC = () => {
  const { currentCity, gridData, selectedCellIds, recalculatedLst } = useApp();

  const cells = useMemo(() => {
    if (!gridData) return [];
    return gridData.features.map((f: any) => f.properties as CellProperties);
  }, [gridData]);

  // Compute stats comparisons
  const citySummary = useMemo(() => {
    if (cells.length === 0) {
      return {
        baselineAvg: 0,
        simulatedAvg: 0,
        tempDrop: 0,
        forestEquivalentHectares: 0,
        cellsCooled: 0,
        critCellsBefore: 0,
        critCellsAfter: 0,
      };
    }

    const baselineSum = cells.reduce((sum: number, c: any) => sum + c.predicted_lst, 0);
    const baselineAvg = baselineSum / cells.length;

    let simulatedSum = 0;
    let critBefore = 0;
    let critAfter = 0;
    let cellsCooled = 0;

    cells.forEach((c: any) => {
      const bTemp = c.predicted_lst;
      const sTemp = recalculatedLst[c.cell_id] || bTemp;
      simulatedSum += sTemp;

      if (bTemp >= 38) critBefore++;
      if (sTemp >= 38) critAfter++;
      if (bTemp - sTemp > 0.05) cellsCooled++;
    });

    const simulatedAvg = simulatedSum / cells.length;
    const tempDrop = baselineAvg - simulatedAvg;

    // Environmental metrics equivalence calculation
    // e.g. 1 cell cooled average by 1°C is equivalent to roughly 0.5 hectares of dense urban forest canopy
    const totalReduction = cells.reduce((sum: number, c: any) => {
      const diff = c.predicted_lst - (recalculatedLst[c.cell_id] || c.predicted_lst);
      return sum + diff;
    }, 0);
    const forestEquivalent = parseFloat((totalReduction * 0.8).toFixed(1));

    return {
      baselineAvg: parseFloat(baselineAvg.toFixed(2)),
      simulatedAvg: parseFloat(simulatedAvg.toFixed(2)),
      tempDrop: parseFloat(tempDrop.toFixed(2)),
      forestEquivalentHectares: forestEquivalent,
      cellsCooled,
      critCellsBefore: critBefore,
      critCellsAfter: critAfter,
    };
  }, [cells, recalculatedLst]);

  // Chart data: Ward level baseline vs simulated
  const wardChartData = useMemo(() => {
    const wards: Record<string, { name: string; base: number[]; sim: number[]; count: number }> = {};

    cells.forEach((c: any) => {
      const w = c.ward_name;
      const bTemp = c.predicted_lst;
      const sTemp = recalculatedLst[c.cell_id] || bTemp;

      if (!wards[w]) {
        wards[w] = { name: w, base: [], sim: [], count: 0 };
      }
      wards[w].base.push(bTemp);
      wards[w].sim.push(sTemp);
      wards[w].count++;
    });

    return Object.values(wards).map(w => {
      const avgBase = w.base.reduce((a, b) => a + b, 0) / w.count;
      const avgSim = w.sim.reduce((a, b) => a + b, 0) / w.count;
      return {
        ward: w.name.split(' ')[0], // short name
        Baseline: parseFloat(avgBase.toFixed(2)),
        Simulated: parseFloat(avgSim.toFixed(2)),
      };
    });
  }, [cells, recalculatedLst]);

  // Export Plan to Text/CSV summary
  const handleExportReport = () => {
    let report = `==================================================\n`;
    report += ` HEATLENS AI // URBAN COOLING INTERVENTION REPORT\n`;
    report += `==================================================\n`;
    report += `City Console: ${currentCity.toUpperCase()}\n`;
    report += `Generated Date: ${new Date().toLocaleString()}\n\n`;
    report += `SUMMARY METRICS:\n`;
    report += `- Baseline Surface Temp Mean: ${citySummary.baselineAvg}°C\n`;
    report += `- Simulated Mitigated Temp Mean: ${citySummary.simulatedAvg}°C\n`;
    report += `- Average Temperature Decay: -${citySummary.tempDrop}°C\n`;
    report += `- Cells Targeted: ${selectedCellIds.length} cells\n`;
    report += `- Carbon Canopy Equivalence: ${citySummary.forestEquivalentHectares} hectares of forest\n`;
    report += `- Critical Heat Zones Mapped (Before): ${citySummary.critCellsBefore} cells\n`;
    report += `- Critical Heat Zones Mapped (After): ${citySummary.critCellsAfter} cells\n\n`;
    
    report += `WARD LEVEL COMPARISON:\n`;
    wardChartData.forEach(w => {
      const diff = parseFloat((w.Baseline - w.Simulated).toFixed(2));
      report += `- ${w.ward}: ${w.Baseline}°C -> ${w.Simulated}°C (-${diff}°C)\n`;
    });
    
    report += `\n==================================================\n`;
    report += `END OF REPORT // LABS DATA IS SUBMITTED FOR ACTION\n`;

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `HeatLens_Report_${currentCity}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-grow flex flex-col gap-8">
      {/* Export Bar */}
      <div className="flex items-center justify-between border-b border-border-glow/40 pb-4">
        <div>
          <span className="text-[10px] uppercase tracking-wider telemetry-text text-cyan-tech font-semibold">
            CITY CONSOLE SUMMARY
          </span>
          <h2 className="text-xl font-space font-bold text-text-primary uppercase tracking-wide mt-0.5">
            Mitigation Audit & Report
          </h2>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={handleExportReport}
          className="uppercase tracking-wider text-xs shadow-md"
          icon={<FileText size={16} />}
          glow
        >
          Export Summary Report
        </Button>
      </div>

      {/* Comparisons Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Baseline Area Temp"
          value={citySummary.baselineAvg}
          unit="°C"
          icon={<Flame size={18} className="text-isro-orange" />}
          subtext="Unmitigated spatial average"
          delay={0.05}
        />
        <StatCard
          title="Simulated Area Temp"
          value={citySummary.simulatedAvg}
          unit="°C"
          icon={<TrendingDown size={18} className="text-success-green" />}
          change={citySummary.tempDrop > 0 ? `-${citySummary.tempDrop}°C` : '0.0°C'}
          changeType="positive"
          subtext="Post-intervention average"
          delay={0.1}
        />
        <StatCard
          title="Critical Cells Mitigated"
          value={citySummary.critCellsBefore - citySummary.critCellsAfter}
          icon={<CheckCircle2 size={18} />}
          subtext={`Before: ${citySummary.critCellsBefore} // After: ${citySummary.critCellsAfter}`}
          delay={0.15}
        />
        <StatCard
          title="Urban Forest Equivalence"
          value={citySummary.forestEquivalentHectares}
          unit="ha"
          icon={<TreePine size={18} className="text-success-green" />}
          subtext="Equivalent cooling canopy area"
          delay={0.2}
        />
      </div>

      {/* Ward-level Comparison Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider telemetry-text text-cyan-tech">
              ZONE BY ZONE COMPARATIVE
            </span>
            <h3 className="text-lg font-space font-bold text-text-primary uppercase tracking-wide mt-1">
              Before vs After Cooling Interventions
            </h3>
            <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
              Comparison of baseline Land Surface Temperatures versus simulated outcomes across individual city administrative zones.
            </p>
          </div>

          <div className="h-72 mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardChartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="ward" stroke="#9AA4BD" tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis stroke="#5C6584" tickLine={false} domain={[25, 45]} tickFormatter={(v) => `${v}°C`} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  formatter={(val: any) => [`${val}°C`, ''] as any}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="Baseline" fill="#FB923C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Simulated" fill="#34D399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Environmental Impact Summary */}
        <Card className="flex flex-col justify-between border-success-green/20">
          <div>
            <span className="text-[10px] uppercase tracking-wider telemetry-text text-success-green font-semibold">
              CARBON & SEQUESTRATION IMPACTS
            </span>
            <h3 className="text-lg font-space font-bold text-text-primary uppercase tracking-wide mt-1 mb-4">
              Sustainability Benefits
            </h3>
            
            <div className="flex flex-col gap-4 text-xs">
              <div className="flex gap-3">
                <div className="p-1 rounded bg-success-green/10 border border-success-green/30 text-success-green shrink-0 mt-0.5">
                  ✓
                </div>
                <div>
                  <h4 className="font-space font-semibold text-text-primary uppercase">CO2 Sequestration</h4>
                  <p className="text-text-muted mt-0.5 leading-relaxed">
                    Carbon absorption is estimated to increase by roughly <strong className="text-text-primary">{(citySummary.forestEquivalentHectares * 2.2).toFixed(1)} metric tons/year</strong> due to simulated canopy expansion.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="p-1 rounded bg-success-green/10 border border-success-green/30 text-success-green shrink-0 mt-0.5">
                  ✓
                </div>
                <div>
                  <h4 className="font-space font-semibold text-text-primary uppercase">Stormwater Interception</h4>
                  <p className="text-text-muted mt-0.5 leading-relaxed">
                    Converting impervious surfaces reduces peak stormwater runoff velocity, intercepting an estimated <strong className="text-text-primary">{(citySummary.forestEquivalentHectares * 15).toFixed(0)}k liters/annum</strong>.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="p-1 rounded bg-success-green/10 border border-success-green/30 text-success-green shrink-0 mt-0.5">
                  ✓
                </div>
                <div>
                  <h4 className="font-space font-semibold text-text-primary uppercase">Human Comfort Index</h4>
                  <p className="text-text-muted mt-0.5 leading-relaxed">
                    Mitigating critical grid cells significantly drops localized heat stress vulnerability indices for an estimated <strong className="text-text-primary">2.4 lakh citizens</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-border-glow/30 flex items-center justify-between text-[10px] text-text-muted font-space">
            <span>MODEL VERSION: V1.8.2</span>
            <span className="text-success-green font-bold uppercase">APPROVED FOR ACTION</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
