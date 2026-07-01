import React, { createContext, useContext, useState, useEffect } from 'react';
import type { CellProperties } from '../utils/aiExplain';

export type CityType = 'indore' | 'ahmedabad';

export interface SliderValues {
  treeCanopy: number; // 0 to 100
  coolRoof: number;   // 0 to 100
  greenRoof: number;  // 0 to 100
  waterFeature: boolean;
}

export interface SavedScenario {
  id: string;
  name: string;
  city: CityType;
  selectedCellCount: number;
  sliders: SliderValues;
  avgReduction: number;
  createdAt: string;
}

interface AppContextProps {
  currentCity: CityType;
  setCurrentCity: (city: CityType) => void;
  gridData: any; // GeoJSON
  featureImportance: any[];
  modelValidation: { r_squared: number; rmse: number; mae: number; n_samples: number } | null;
  coefficients: any;
  loading: boolean;
  selectedCellIds: string[];
  setSelectedCellIds: React.Dispatch<React.SetStateAction<string[]>>;
  toggleCellSelection: (cellId: string) => void;
  selectWards: (wardName: string) => void;
  clearSelection: () => void;
  sliders: SliderValues;
  setSliders: React.Dispatch<React.SetStateAction<SliderValues>>;
  resetSliders: () => void;
  autoOptimize: (budget: number) => void;
  savedScenarios: SavedScenario[];
  saveCurrentScenario: (name: string) => Promise<void>;
  deleteScenario: (id: string) => void;
  recalculatedLst: Record<string, number>; // maps cellId to new temp
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentCity, setCurrentCity] = useState<CityType>('indore');
  const [gridData, setGridData] = useState<any>(null);
  const [featureImportance, setFeatureImportance] = useState<any[]>([]);
  const [modelValidation, setModelValidation] = useState<any>(null);
  const [coefficients, setCoefficients] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Selection state
  const [selectedCellIds, setSelectedCellIds] = useState<string[]>([]);
  
  // Sliders state
  const [sliders, setSliders] = useState<SliderValues>({
    treeCanopy: 0,
    coolRoof: 0,
    greenRoof: 0,
    waterFeature: false,
  });

  // Saved scenarios state
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);

  // Recalculated temperatures mapping
  const [recalculatedLst, setRecalculatedLst] = useState<Record<string, number>>({});

  // Reset selection and sliders when city changes
  useEffect(() => {
    setSelectedCellIds([]);
    setSliders({
      treeCanopy: 0,
      coolRoof: 0,
      greenRoof: 0,
      waterFeature: false,
    });
  }, [currentCity]);

  // Load datasets on city change
  useEffect(() => {
    const fetchCityData = async () => {
      setLoading(true);
      // Simulate small mission-control computing delay for loading spinner (400ms)
      const delayPromise = new Promise(resolve => setTimeout(resolve, 450));
      
      try {
        const gridRes = await fetch(`/data/${currentCity}/grid.geojson`);
        const gridJson = await gridRes.json();
        
        const fiRes = await fetch(`/data/${currentCity}/feature_importance.json`);
        const fiJson = await fiRes.json();
        
        const mvRes = await fetch(`/data/${currentCity}/model_validation.json`);
        const mvJson = await mvRes.json();

        const coeffRes = await fetch(`/data/intervention_coefficients.json`);
        const coeffJson = await coeffRes.json();

        await delayPromise;

        setGridData(gridJson);
        setFeatureImportance(fiJson);
        setModelValidation(mvJson);
        setCoefficients(coeffJson);
      } catch (err) {
        console.error('Failed to fetch geospatial data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCityData();
  }, [currentCity]);

  // Read saved scenarios from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('heatlens_saved_scenarios');
    if (stored) {
      try {
        setSavedScenarios(JSON.parse(stored));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Compute live UHI simulation logic
  useEffect(() => {
    if (!gridData || !coefficients) return;

    const newTemps: Record<string, number> = {};
    const coef = coefficients;

    gridData.features.forEach((feat: any) => {
      const props = feat.properties as CellProperties;
      const isSelected = selectedCellIds.includes(props.cell_id);

      if (isSelected) {
        let delta = 0;
        // tree canopy: -1.4°C per +10%
        delta += (sliders.treeCanopy / 10) * coef.tree_canopy.per_10pct_cover;
        // cool roof: -0.6°C per +10%
        delta += (sliders.coolRoof / 10) * coef.cool_roof.per_10pct_adoption;
        // green roof: -0.4°C per +10%
        delta += (sliders.greenRoof / 10) * coef.green_roof.per_10pct_adoption;
        // water feature: -1.2°C if toggle and distance is within 250m
        if (sliders.waterFeature && props.dist_to_water_m < coef.water_feature.radius_m) {
          delta += coef.water_feature.fixed_effect;
        }

        // Clamp so temperature cannot drop below (baseline_lst - 6)
        const finalLst = Math.max(props.predicted_lst - 6.0, props.predicted_lst + delta);
        newTemps[props.cell_id] = parseFloat(finalLst.toFixed(2));
      } else {
        newTemps[props.cell_id] = props.predicted_lst;
      }
    });

    setRecalculatedLst(newTemps);
  }, [gridData, coefficients, selectedCellIds, sliders]);

  const toggleCellSelection = (cellId: string) => {
    setSelectedCellIds(prev => 
      prev.includes(cellId) 
        ? prev.filter(id => id !== cellId) 
        : [...prev, cellId]
    );
  };

  const selectWards = (wardName: string) => {
    if (!gridData) return;
    
    // Find all cell IDs in this ward
    const wardCellIds = gridData.features
      .filter((feat: any) => feat.properties.ward_name === wardName)
      .map((feat: any) => feat.properties.cell_id);

    // If all are already selected, deselect them. Otherwise, select all.
    const allSelected = wardCellIds.every((id: string) => selectedCellIds.includes(id));
    if (allSelected) {
      setSelectedCellIds(prev => prev.filter(id => !wardCellIds.includes(id)));
    } else {
      setSelectedCellIds(prev => Array.from(new Set([...prev, ...wardCellIds])));
    }
  };

  const clearSelection = () => {
    setSelectedCellIds([]);
  };

  const resetSliders = () => {
    setSliders({
      treeCanopy: 0,
      coolRoof: 0,
      greenRoof: 0,
      waterFeature: false,
    });
  };

  // Greedy allocator optimizer logic
  const autoOptimize = (budget: number) => {
    if (!gridData) return;

    // Rank cells: sort by current baseline LST descending (hottest cells first)
    const rankedCells = [...gridData.features]
      .map((feat: any) => feat.properties as CellProperties)
      .sort((a, b) => b.baseline_lst - a.baseline_lst);

    // Take top N (budget) cells
    const topCells = rankedCells.slice(0, budget).map(c => c.cell_id);

    setSelectedCellIds(topCells);

    // Set a balanced, highly effective intervention mix
    setSliders({
      treeCanopy: 40,   // -5.6°C reduction target max
      coolRoof: 50,     // -3.0°C reduction target max
      greenRoof: 30,    // -1.2°C reduction target max
      waterFeature: true,
    });
  };

  const saveCurrentScenario = async (name: string) => {
    if (selectedCellIds.length === 0) return;

    // Calculate average temperature reduction
    let totalReduction = 0;
    selectedCellIds.forEach(id => {
      const feat = gridData?.features.find((f: any) => f.properties.cell_id === id);
      if (feat) {
        const baseline = feat.properties.predicted_lst;
        const simulated = recalculatedLst[id] || baseline;
        totalReduction += (baseline - simulated);
      }
    });
    const avgReduction = parseFloat((totalReduction / selectedCellIds.length).toFixed(2));

    const newScenario: SavedScenario = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      city: currentCity,
      selectedCellCount: selectedCellIds.length,
      sliders: { ...sliders },
      avgReduction,
      createdAt: new Date().toISOString(),
    };

    const updated = [newScenario, ...savedScenarios];
    setSavedScenarios(updated);
    localStorage.setItem('heatlens_saved_scenarios', JSON.stringify(updated));

    // Optional Supabase DB insert stub
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey) {
      try {
        console.log("Supabase config detected. Saving scenario to database...");
        // Here, we would import and call the Supabase client:
        // await supabase.from('saved_scenarios').insert(newScenario)
      } catch (err) {
        console.warn("Supabase save failed, fallback to local storage succeeded.", err);
      }
    }
  };

  const deleteScenario = (id: string) => {
    const updated = savedScenarios.filter(s => s.id !== id);
    setSavedScenarios(updated);
    localStorage.setItem('heatlens_saved_scenarios', JSON.stringify(updated));
  };

  return (
    <AppContext.Provider
      value={{
        currentCity,
        setCurrentCity,
        gridData,
        featureImportance,
        modelValidation,
        coefficients,
        loading,
        selectedCellIds,
        setSelectedCellIds,
        toggleCellSelection,
        selectWards,
        clearSelection,
        sliders,
        setSliders,
        resetSliders,
        autoOptimize,
        savedScenarios,
        saveCurrentScenario,
        deleteScenario,
        recalculatedLst,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
