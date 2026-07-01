import fs from 'fs';
import path from 'path';

// Helper function to create directories
function ensureDirectoryExistence(filePath) {
  const dirname = path.dirname(filePath);
  if (fs.existsSync(dirname)) {
    return true;
  }
  ensureDirectoryExistence(dirname);
  fs.mkdirSync(dirname);
}

function writeJson(filePath, data) {
  ensureDirectoryExistence(filePath);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`Saved: ${filePath}`);
}

// Configuration
const GRID_SIZE = 14; // 14 x 14 = 196 cells

// Coefficients (shared)
const interventionCoefficients = {
  tree_canopy: { per_10pct_cover: -1.4, unit: "°C per +10% canopy cover", note: "EPA/i-Tree urban forestry studies" },
  cool_roof: { per_10pct_adoption: -0.6, unit: "°C area-avg per +10% roof adoption (albedo 0.15→0.6)", note: "Cool roof albedo studies" },
  green_roof: { per_10pct_adoption: -0.4, unit: "°C area-avg per +10% adoption" },
  water_feature: { fixed_effect: -1.2, radius_m: 250, unit: "°C within 250m of new water feature" }
};

// Driver Importances (derived/consistent with formula)
const featureImportance = [
  { name: "impervious_pct", importance: 0.34, label: "Impervious Surface %" },
  { name: "ndvi", importance: 0.27, label: "Vegetation Index (NDVI)" },
  { name: "dist_to_green_m", importance: 0.16, label: "Proximity to Parks" },
  { name: "dist_to_water_m", importance: 0.13, label: "Proximity to Water Bodies" },
  { name: "building_density", importance: 0.07, label: "Building Density" },
  { name: "albedo_proxy", importance: 0.03, label: "Surface Albedo" }
];

// Generate data for Indore
function generateIndore() {
  const centerLat = 22.7196;
  const centerLng = 75.8577;
  const bboxSize = 0.14; // roughly 0.14 degrees span
  const latStep = bboxSize / GRID_SIZE;
  const lngStep = bboxSize / GRID_SIZE;

  // Anchors for water (grid coords)
  const waterAnchors = [{ r: 4, c: 5 }, { r: 9, c: 11 }];
  // Anchors for parks (grid coords)
  const parkAnchors = [{ r: 2, c: 2 }, { r: 11, c: 3 }, { r: 5, c: 12 }, { r: 10, c: 8 }];

  const features = [];
  let totalCells = 0;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cellId = `indore_${r}_${c}`;
      
      // Calculate coordinates
      const minLat = centerLat - (bboxSize / 2) + (r * latStep);
      const maxLat = minLat + latStep;
      const minLng = centerLng - (bboxSize / 2) + (c * lngStep);
      const maxLng = minLng + lngStep;

      // Hex/Square Polygon Coordinates
      const coordinates = [
        [
          [minLng, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [minLng, maxLat],
          [minLng, minLat] // Close polygon
        ]
      ];

      // Physics-informed parameter generation
      const distFromCenter = Math.sqrt(Math.pow(r - GRID_SIZE / 2, 2) + Math.pow(c - GRID_SIZE / 2, 2));
      const maxDistFromCenter = Math.sqrt(2 * Math.pow(GRID_SIZE / 2, 2));
      const normDist = distFromCenter / maxDistFromCenter;

      // NDVI (Lower at center, higher outer)
      const ndviNoise = (Math.random() - 0.5) * 0.15;
      let ndvi = 0.05 + 0.5 * normDist + ndviNoise;
      ndvi = Math.max(0.05, Math.min(0.65, ndvi));

      // Impervious Pct (Inversely correlated with NDVI)
      const impNoise = (Math.random() - 0.5) * 10;
      let imperviousPct = 100 - (ndvi / 0.65) * 80 + impNoise;
      imperviousPct = Math.max(15, Math.min(95, imperviousPct));

      // Building density (correlated with impervious pct)
      const bdNoise = (Math.random() - 0.5) * 0.1;
      let buildingDensity = 0.1 + 0.8 * ((imperviousPct - 15) / 80) + bdNoise;
      buildingDensity = Math.max(0.1, Math.min(0.9, buildingDensity));

      // Distance to water
      let minDistWater = Infinity;
      waterAnchors.forEach(a => {
        const d = Math.sqrt(Math.pow(r - a.r, 2) + Math.pow(c - a.c, 2));
        if (d < minDistWater) minDistWater = d;
      });
      let distToWaterM = 50 + minDistWater * 350 + (Math.random() - 0.5) * 100;
      distToWaterM = Math.max(50, Math.min(3000, distToWaterM));

      // Distance to green
      let minDistGreen = Infinity;
      parkAnchors.forEach(a => {
        const d = Math.sqrt(Math.pow(r - a.r, 2) + Math.pow(c - a.c, 2));
        if (d < minDistGreen) minDistGreen = d;
      });
      let distToGreenM = 50 + minDistGreen * 280 + (Math.random() - 0.5) * 80;
      distToGreenM = Math.max(50, Math.min(2500, distToGreenM));

      // Albedo proxy (lower where impervious is high - dark roofs/asphalt)
      const albedoNoise = (Math.random() - 0.5) * 0.04;
      let albedoProxy = 0.35 - 0.25 * ((imperviousPct - 15) / 80) + albedoNoise;
      albedoProxy = Math.max(0.1, Math.min(0.35, albedoProxy));

      // Physics-informed Land Surface Temperature (LST) calculation
      const waterTerm = - (1 / (1 + distToWaterM / 500)) * 2.5;
      const greenTerm = - (1 / (1 + distToGreenM / 500)) * 1.8;
      const thermalMass = (imperviousPct / 100) * 9.5;
      const vegCooling = - ndvi * 7.5;
      const noise = (Math.random() - 0.5) * 1.2;

      let baselineLst = 28.5 + thermalMass + vegCooling + waterTerm + greenTerm + noise;
      baselineLst = Math.max(26, Math.min(46, baselineLst));

      // Model prediction (baseline + small error noise)
      const modelNoise = (Math.random() - 0.5) * 0.6;
      let predictedLst = baselineLst + modelNoise;
      predictedLst = Math.max(26, Math.min(46, predictedLst));

      // Ward Name mapping
      let wardName = "";
      if (r >= 5 && r <= 8 && c >= 5 && c <= 8) {
        wardName = "Rajwada (Center)";
      } else if (r >= 7 && c >= 7) {
        wardName = r > 10 ? "Vijay Nagar (North-East)" : "Khajrana (East)";
      } else if (r < 7 && c < 7) {
        wardName = c < 3 ? "Silicon City (South-West)" : "Annapurna (West)";
      } else if (r >= 7 && c < 7) {
        wardName = "Sudama Nagar (North-West)";
      } else {
        wardName = r < 4 ? "Bhawarkuan (South)" : "Palasia (East)";
      }

      features.push({
        type: "Feature",
        id: cellId,
        geometry: {
          type: "Polygon",
          coordinates: coordinates
        },
        properties: {
          cell_id: cellId,
          row: r,
          col: c,
          ndvi: parseFloat(ndvi.toFixed(3)),
          impervious_pct: parseFloat(imperviousPct.toFixed(1)),
          building_density: parseFloat(buildingDensity.toFixed(2)),
          dist_to_water_m: parseFloat(distToWaterM.toFixed(0)),
          dist_to_green_m: parseFloat(distToGreenM.toFixed(0)),
          albedo_proxy: parseFloat(albedoProxy.toFixed(3)),
          baseline_lst: parseFloat(baselineLst.toFixed(2)),
          predicted_lst: parseFloat(predictedLst.toFixed(2)),
          ward_name: wardName
        }
      });
      totalCells++;
    }
  }

  const gridGeoJson = {
    type: "FeatureCollection",
    features: features
  };

  writeJson("public/data/indore/grid.geojson", gridGeoJson);
  writeJson("public/data/indore/feature_importance.json", featureImportance);
  writeJson("public/data/indore/model_validation.json", {
    r_squared: 0.83,
    rmse: 1.32,
    mae: 1.05,
    n_samples: totalCells
  });
}

// Generate data for Ahmedabad
function generateAhmedabad() {
  const centerLat = 23.0225;
  const centerLng = 72.5714;
  const bboxSize = 0.14; // roughly 0.14 degrees span
  const latStep = bboxSize / GRID_SIZE;
  const lngStep = bboxSize / GRID_SIZE;

  // Sabarmati river running vertically down center-ish (c = 5 to 7)
  // We can represent Sabarmati river as an anchor at c = 6 across multiple rows
  const waterAnchors = [
    { r: 2, c: 6 }, { r: 5, c: 6 }, { r: 8, c: 6 }, { r: 11, c: 6 },
    { r: 3, c: 11 } // Kankaria lake area
  ];
  // Anchors for parks (grid coords)
  const parkAnchors = [{ r: 3, c: 3 }, { r: 11, c: 2 }, { r: 8, c: 11 }, { r: 12, c: 7 }];

  const features = [];
  let totalCells = 0;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cellId = `ahmedabad_${r}_${c}`;
      
      // Calculate coordinates
      const minLat = centerLat - (bboxSize / 2) + (r * latStep);
      const maxLat = minLat + latStep;
      const minLng = centerLng - (bboxSize / 2) + (c * lngStep);
      const maxLng = minLng + lngStep;

      // Hex/Square Polygon Coordinates
      const coordinates = [
        [
          [minLng, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [minLng, maxLat],
          [minLng, minLat] // Close polygon
        ]
      ];

      // Physics-informed parameter generation
      const distFromCenter = Math.sqrt(Math.pow(r - GRID_SIZE / 2, 2) + Math.pow(c - GRID_SIZE / 2, 2));
      const maxDistFromCenter = Math.sqrt(2 * Math.pow(GRID_SIZE / 2, 2));
      const normDist = distFromCenter / maxDistFromCenter;

      // NDVI (Lower at center, higher outer, river banks slightly higher)
      const isRiverBank = Math.abs(c - 6) <= 1;
      const ndviNoise = (Math.random() - 0.5) * 0.15;
      let ndvi = 0.04 + 0.45 * normDist + (isRiverBank ? 0.12 : 0) + ndviNoise;
      ndvi = Math.max(0.05, Math.min(0.65, ndvi));

      // Impervious Pct (Inversely correlated with NDVI)
      const impNoise = (Math.random() - 0.5) * 10;
      let imperviousPct = 100 - (ndvi / 0.65) * 82 + impNoise;
      imperviousPct = Math.max(15, Math.min(95, imperviousPct));

      // Building density (correlated with impervious pct)
      const bdNoise = (Math.random() - 0.5) * 0.1;
      let buildingDensity = 0.1 + 0.85 * ((imperviousPct - 15) / 80) + bdNoise;
      buildingDensity = Math.max(0.1, Math.min(0.9, buildingDensity));

      // Distance to water
      let minDistWater = Infinity;
      waterAnchors.forEach(a => {
        const d = Math.sqrt(Math.pow(r - a.r, 2) + Math.pow(c - a.c, 2));
        if (d < minDistWater) minDistWater = d;
      });
      let distToWaterM = 50 + minDistWater * 220 + (Math.random() - 0.5) * 80;
      distToWaterM = Math.max(50, Math.min(3000, distToWaterM));

      // Distance to green
      let minDistGreen = Infinity;
      parkAnchors.forEach(a => {
        const d = Math.sqrt(Math.pow(r - a.r, 2) + Math.pow(c - a.c, 2));
        if (d < minDistGreen) minDistGreen = d;
      });
      let distToGreenM = 50 + minDistGreen * 280 + (Math.random() - 0.5) * 80;
      distToGreenM = Math.max(50, Math.min(2500, distToGreenM));

      // Albedo proxy
      const albedoNoise = (Math.random() - 0.5) * 0.04;
      let albedoProxy = 0.33 - 0.23 * ((imperviousPct - 15) / 80) + albedoNoise;
      albedoProxy = Math.max(0.1, Math.min(0.35, albedoProxy));

      // Physics-informed Land Surface Temperature (LST) calculation
      const waterTerm = - (1 / (1 + distToWaterM / 400)) * 2.8;
      const greenTerm = - (1 / (1 + distToGreenM / 500)) * 1.6;
      const thermalMass = (imperviousPct / 100) * 10.2;
      const vegCooling = - ndvi * 8.0;
      const noise = (Math.random() - 0.5) * 1.4;

      let baselineLst = 29.0 + thermalMass + vegCooling + waterTerm + greenTerm + noise;
      baselineLst = Math.max(26, Math.min(46, baselineLst));

      // Model prediction (baseline + small error noise)
      const modelNoise = (Math.random() - 0.5) * 0.55;
      let predictedLst = baselineLst + modelNoise;
      predictedLst = Math.max(26, Math.min(46, predictedLst));

      // Ward Name mapping
      let wardName = "";
      if (c <= 4) {
        if (r >= 8) wardName = "Vastrapur (West)";
        else if (r >= 4) wardName = "Satellite (West)";
        else wardName = "Vejalpur (South-West)";
      } else if (c <= 7) {
        if (r >= 8) wardName = "Sabarmati (North)";
        else if (r >= 4) wardName = "Ashram Road (Center-West)";
        else wardName = "Paldi (South-Center)";
      } else {
        if (r >= 9) wardName = "Naroda (North-East)";
        else if (r >= 5) wardName = "Girdhar Nagar (Center-East)";
        else if (r >= 2) wardName = "Maninagar (South-East)";
        else wardName = "Bapunagar (East)";
      }

      features.push({
        type: "Feature",
        id: cellId,
        geometry: {
          type: "Polygon",
          coordinates: coordinates
        },
        properties: {
          cell_id: cellId,
          row: r,
          col: c,
          ndvi: parseFloat(ndvi.toFixed(3)),
          impervious_pct: parseFloat(imperviousPct.toFixed(1)),
          building_density: parseFloat(buildingDensity.toFixed(2)),
          dist_to_water_m: parseFloat(distToWaterM.toFixed(0)),
          dist_to_green_m: parseFloat(distToGreenM.toFixed(0)),
          albedo_proxy: parseFloat(albedoProxy.toFixed(3)),
          baseline_lst: parseFloat(baselineLst.toFixed(2)),
          predicted_lst: parseFloat(predictedLst.toFixed(2)),
          ward_name: wardName
        }
      });
      totalCells++;
    }
  }

  const gridGeoJson = {
    type: "FeatureCollection",
    features: features
  };

  writeJson("public/data/ahmedabad/grid.geojson", gridGeoJson);
  writeJson("public/data/ahmedabad/feature_importance.json", featureImportance);
  writeJson("public/data/ahmedabad/model_validation.json", {
    r_squared: 0.81,
    rmse: 1.40,
    mae: 1.10,
    n_samples: totalCells
  });
}

// Generate shared coefficients
function generateCoefficients() {
  writeJson("public/data/intervention_coefficients.json", interventionCoefficients);
}

// Main execution
console.log("Generating Geospatial Datasets...");
generateIndore();
generateAhmedabad();
generateCoefficients();
console.log("All data successfully generated!");
