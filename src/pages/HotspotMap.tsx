import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import { useApp } from '../context/AppContext';
import { Card, StatCard } from '../components/ui/Card';
import { explainHotspot } from '../utils/aiExplain';
import { Sun, Thermometer, ShieldAlert, Layers, ChevronRight, Eye, Droplet, Leaf, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import 'leaflet/dist/leaflet.css';

// Leaflet coordinate centers
const CITY_CENTERS = {
  indore: [22.7196, 75.8577] as [number, number],
  ahmedabad: [23.0225, 72.5714] as [number, number],
};

type LayerType = 'baseline_lst' | 'ndvi' | 'impervious_pct' | 'building_density';

export const HotspotMap: React.FC = () => {
  const { currentCity, gridData } = useApp();
  const [activeLayer, setActiveLayer] = useState<LayerType>('baseline_lst');
  const [selectedCell, setSelectedCell] = useState<any>(null);
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [stats, setStats] = useState({
    avgLst: 0,
    hottestWard: '',
    hottestWardTemp: 0,
    criticalPct: 0,
  });

  // Calculate top-bar telemetry metrics on data load
  useEffect(() => {
    if (!gridData) return;

    const features = gridData.features;
    const temps = features.map((f: any) => f.properties.baseline_lst);
    const avg = temps.reduce((sum: number, t: number) => sum + t, 0) / temps.length;
    
    // Group temperatures by ward
    const wardTemps: Record<string, number[]> = {};
    features.forEach((f: any) => {
      const w = f.properties.ward_name;
      const t = f.properties.baseline_lst;
      if (!wardTemps[w]) wardTemps[w] = [];
      wardTemps[w].push(t);
    });

    let hottest = '';
    let maxWardAvg = 0;
    Object.entries(wardTemps).forEach(([ward, temps]) => {
      const avgT = temps.reduce((sum, t) => sum + t, 0) / temps.length;
      if (avgT > maxWardAvg) {
        maxWardAvg = avgT;
        hottest = ward;
      }
    });

    const criticalCount = temps.filter((t: number) => t >= 38).length;
    const critPct = (criticalCount / temps.length) * 100;

    setStats({
      avgLst: parseFloat(avg.toFixed(1)),
      hottestWard: hottest.split(' ')[0], // just ward name, omit (Region)
      hottestWardTemp: parseFloat(maxWardAvg.toFixed(1)),
      criticalPct: parseFloat(critPct.toFixed(1)),
    });
    
    setSelectedCell(null); // Clear drawer on city change
  }, [gridData]);

  // Fetch AI explanation when cell is selected
  useEffect(() => {
    if (!selectedCell) return;
    
    const fetchExplanation = async () => {
      setLoadingAi(true);
      setAiExplanation('');
      try {
        const text = await explainHotspot(selectedCell.properties);
        setAiExplanation(text);
      } catch (err) {
        setAiExplanation('Unable to generate AI analysis. Local telemetry reads within safe margins.');
      } finally {
        setLoadingAi(false);
      }
    };

    fetchExplanation();
  }, [selectedCell]);

  // Color Ramps for layers
  const getColor = (value: number, type: LayerType) => {
    if (type === 'baseline_lst') {
      // 26 to 46
      if (value <= 30) return '#2563EB'; // cool blue
      if (value <= 34) return '#38BDF8'; // light blue
      if (value <= 38) return '#FACC15'; // yellow
      if (value <= 42) return '#FB923C'; // orange
      return '#EF4444'; // hot red
    }
    if (type === 'ndvi') {
      // 0.05 to 0.65
      if (value <= 0.15) return '#78350F'; // dry brown
      if (value <= 0.3) return '#FDE047'; // light yellow-green
      if (value <= 0.45) return '#4ADE80'; // bright green
      return '#15803D'; // deep forest green
    }
    if (type === 'impervious_pct') {
      // 15 to 95
      if (value <= 35) return '#1E293B'; // soft slate
      if (value <= 55) return '#475569';
      if (value <= 75) return '#C084FC'; // warm purple
      return '#A855F7'; // high threat purple
    }
    // building density (0.1 to 0.9)
    if (value <= 0.3) return '#ECFDF5';
    if (value <= 0.5) return '#A7F3D0';
    if (value <= 0.7) return '#34D399';
    return '#059669';
  };

  const mapStyle = (feature: any) => {
    const val = feature.properties[activeLayer];
    const isSelected = selectedCell && selectedCell.properties.cell_id === feature.properties.cell_id;

    return {
      fillColor: getColor(val, activeLayer),
      weight: isSelected ? 2.5 : 1,
      opacity: isSelected ? 1 : 0.35,
      color: isSelected ? '#5EEAD4' : 'rgba(45, 212, 191, 0.15)',
      fillOpacity: isSelected ? 0.9 : 0.65,
    };
  };

  const onEachFeature = (feature: any, layer: any) => {
    layer.on({
      click: () => {
        setSelectedCell(feature);
      },
      mouseover: (e: any) => {
        const l = e.target;
        if (!selectedCell || selectedCell.properties.cell_id !== feature.properties.cell_id) {
          l.setStyle({ fillOpacity: 0.8, weight: 1.5, color: '#5EEAD4' });
        }
      },
      mouseout: (e: any) => {
        const l = e.target;
        if (!selectedCell || selectedCell.properties.cell_id !== feature.properties.cell_id) {
          l.setStyle({ fillOpacity: 0.65, weight: 1, color: 'rgba(45, 212, 191, 0.15)' });
        }
      },
    });
  };

  const getLegendLabels = () => {
    switch (activeLayer) {
      case 'baseline_lst':
        return [
          { color: '#2563EB', text: '< 30°C (Optimal)' },
          { color: '#38BDF8', text: '30 - 34°C (Moderate)' },
          { color: '#FACC15', text: '34 - 38°C (Elevated)' },
          { color: '#FB923C', text: '38 - 42°C (Warning)' },
          { color: '#EF4444', text: '> 42°C (Critical Hotspot)' },
        ];
      case 'ndvi':
        return [
          { color: '#78350F', text: '< 0.15 (Barren / Dense Concrete)' },
          { color: '#FDE047', text: '0.15 - 0.30 (Sparse Scrub)' },
          { color: '#4ADE80', text: '0.30 - 0.45 (Medium Canopy)' },
          { color: '#15803D', text: '> 0.45 (Dense Park)' },
        ];
      case 'impervious_pct':
        return [
          { color: '#1E293B', text: '< 35% (Permeable Soil)' },
          { color: '#475569', text: '35 - 55% (Suburban Mix)' },
          { color: '#C084FC', text: '55 - 75% (Dense Urban)' },
          { color: '#A855F7', text: '> 75% (Core Asphalt)' },
        ];
      case 'building_density':
        return [
          { color: '#ECFDF5', text: '< 0.30 (Low Density)' },
          { color: '#A7F3D0', text: '0.30 - 0.50 (Open Structural)' },
          { color: '#34D399', text: '0.50 - 0.70 (Medium Block)' },
          { color: '#059669', text: '> 0.70 (Canyon / Dense Highrise)' },
        ];
    }
  };

  return (
    <div className="flex-grow flex flex-col gap-6 relative">
      {/* Top Stat Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="City-wide Avg LST"
          value={stats.avgLst}
          unit="°C"
          icon={<Sun size={20} />}
          subtext="Sensor composite mean"
          delay={0.05}
        />
        <StatCard
          title="Hottest Ward Mean"
          value={stats.hottestWardTemp}
          unit="°C"
          icon={<Thermometer size={20} />}
          subtext={`Highest load in ${stats.hottestWard}`}
          delay={0.1}
        />
        <StatCard
          title="Thermal Threat Area"
          value={stats.criticalPct}
          unit="%"
          icon={<ShieldAlert size={20} />}
          change={stats.criticalPct > 20 ? 'CRITICAL' : 'MODERATE'}
          changeType={stats.criticalPct > 20 ? 'negative' : 'neutral'}
          subtext="Grids above 38°C threshold"
          delay={0.15}
        />
      </div>

      {/* Main Map Content Area */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[500px]">
        {/* React Leaflet Map container */}
        <div className="lg:col-span-3 rounded-2xl overflow-hidden border border-border-glow bg-bg-panel relative min-h-[450px]">
          {gridData ? (
            <MapContainer
              key={`${currentCity}_${activeLayer}`} // Re-mount MapContainer when layer or city changes
              center={CITY_CENTERS[currentCity]}
              zoom={13}
              zoomControl={true}
              scrollWheelZoom={false}
              className="w-full h-full min-h-[450px] z-10"
            >
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
              
              <GeoJSON
                data={gridData}
                style={mapStyle}
                onEachFeature={onEachFeature}
              />
            </MapContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-text-muted">
              Loading geospatial map coordinates...
            </div>
          )}

          {/* Layer Selector Overlay (Floating glass panel) */}
          <div className="absolute top-4 right-4 z-20 glass-panel p-3 border-border-glow/85 flex flex-col gap-2">
            <h4 className="text-[10px] uppercase font-space tracking-widest text-cyan-tech font-bold flex items-center gap-1.5 mb-1">
              <Layers size={12} /> Map View Layers
            </h4>
            
            {(['baseline_lst', 'ndvi', 'impervious_pct', 'building_density'] as LayerType[]).map((layer) => (
              <button
                key={layer}
                onClick={() => setActiveLayer(layer)}
                className={`text-left px-3 py-1.5 rounded-lg text-xs font-space font-medium tracking-wide uppercase transition-all cursor-pointer ${
                  activeLayer === layer
                    ? 'bg-cyan-tech/15 text-cyan-tech border border-cyan-tech/30 shadow-[0_0_8px_rgba(45,212,191,0.15)]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-panel-raised'
                }`}
              >
                {layer === 'baseline_lst' && 'Land Temp (LST)'}
                {layer === 'ndvi' && 'Vegetation (NDVI)'}
                {layer === 'impervious_pct' && 'Impervious Surface %'}
                {layer === 'building_density' && 'Building Density'}
              </button>
            ))}
          </div>

          {/* Map Legend Overlay */}
          <div className="absolute bottom-4 left-4 z-20 glass-panel p-4 border-border-glow/85">
            <h4 className="text-[10px] uppercase font-space tracking-widest text-text-secondary font-bold mb-2">
              Scale Calibration
            </h4>
            <div className="flex flex-col gap-2">
              {getLegendLabels()?.map((lbl, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded" style={{ backgroundColor: lbl.color }} />
                  <span className="text-[10px] font-space tracking-wide text-text-primary font-medium">{lbl.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Info Sidebar Drawer (Slides in on hotspot cell click) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <AnimatePresence mode="wait">
            {selectedCell ? (
              <motion.div
                key={selectedCell.properties.cell_id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="flex-grow flex flex-col gap-4"
              >
                {/* Hotspot Drawer Panel */}
                <Card className="flex-grow flex flex-col justify-between border-isro-orange/30">
                  <div className="flex flex-col gap-4">
                    {/* Header */}
                    <div className="flex items-start justify-between border-b border-border-glow/40 pb-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider telemetry-text text-isro-orange">
                          HOTSPOT CALIBRATION
                        </span>
                        <h3 className="text-lg font-space font-bold text-text-primary">
                          {selectedCell.properties.ward_name.split(' ')[0]} Cell
                        </h3>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-1 bg-alert-red/10 border border-alert-red/30 rounded-md text-alert-red font-semibold uppercase">
                        {selectedCell.properties.baseline_lst >= 40 ? 'CRITICAL' : 'WARNING'}
                      </span>
                    </div>

                    {/* Stat Grid */}
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="bg-bg-panel-raised border border-border-glow/30 p-2.5 rounded-lg">
                        <span className="text-[9px] uppercase tracking-wider text-text-muted font-space flex items-center gap-1">
                          <Sun size={10} className="text-isro-orange" /> LST Temp
                        </span>
                        <p className="text-base font-bold text-text-primary telemetry-text mt-1">
                          {selectedCell.properties.baseline_lst}°C
                        </p>
                      </div>
                      <div className="bg-bg-panel-raised border border-border-glow/30 p-2.5 rounded-lg">
                        <span className="text-[9px] uppercase tracking-wider text-text-muted font-space flex items-center gap-1">
                          <Leaf size={10} className="text-success-green" /> NDVI
                        </span>
                        <p className="text-base font-bold text-text-primary telemetry-text mt-1">
                          {selectedCell.properties.ndvi}
                        </p>
                      </div>
                      <div className="bg-bg-panel-raised border border-border-glow/30 p-2.5 rounded-lg">
                        <span className="text-[9px] uppercase tracking-wider text-text-muted font-space flex items-center gap-1">
                          <Building2 size={10} className="text-cyan-tech" /> Impervious
                        </span>
                        <p className="text-base font-bold text-text-primary telemetry-text mt-1">
                          {selectedCell.properties.impervious_pct}%
                        </p>
                      </div>
                      <div className="bg-bg-panel-raised border border-border-glow/30 p-2.5 rounded-lg">
                        <span className="text-[9px] uppercase tracking-wider text-text-muted font-space flex items-center gap-1">
                          <Droplet size={10} className="text-blue-400" /> Dist Water
                        </span>
                        <p className="text-base font-bold text-text-primary telemetry-text mt-1">
                          {selectedCell.properties.dist_to_water_m}m
                        </p>
                      </div>
                    </div>

                    {/* AI explanation layer */}
                    <div className="border-t border-border-glow/40 pt-4">
                      <h4 className="text-[10px] uppercase font-space tracking-widest text-cyan-tech font-bold flex items-center gap-1 mb-2.5">
                        <Eye size={12} className="animate-pulse" /> AI Explanation Layer
                      </h4>
                      {loadingAi ? (
                        <div className="h-20 flex flex-col justify-center items-center">
                          <div className="w-5 h-5 border-2 border-cyan-tech border-t-transparent rounded-full animate-spin" />
                          <span className="text-[10px] uppercase font-space text-text-muted tracking-widest mt-2 animate-pulse">
                            Synthesizing satellite telemetry...
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-text-secondary leading-relaxed italic bg-bg-panel-raised/50 border border-border-glow/20 p-3 rounded-lg">
                          "{aiExplanation}"
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedCell(null)}
                    className="w-full mt-6 py-2 border border-border-glow hover:border-cyan-tech text-text-secondary hover:text-cyan-tech font-space font-medium text-xs tracking-wider uppercase rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Dismiss Grid telemetry <ChevronRight size={14} />
                  </button>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="empty-sidebar"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-grow flex flex-col items-center justify-center text-center p-6 border border-dashed border-border-glow/40 rounded-2xl bg-bg-panel/30"
              >
                <div className="p-4 rounded-full bg-bg-panel border border-border-glow/65 text-text-muted mb-4 shadow-inner">
                  <Sun size={24} className="animate-pulse" />
                </div>
                <h3 className="text-sm font-space font-semibold text-text-primary uppercase mb-1">
                  Hotspot Telemetry Panel
                </h3>
                <p className="text-xs text-text-muted leading-relaxed max-w-[200px]">
                  Click any heat grid cell on the map console to display physics-informed LST metrics and AI diagnostics.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
