export interface CellProperties {
  cell_id: string;
  row: number;
  col: number;
  ndvi: number;
  impervious_pct: number;
  building_density: number;
  dist_to_water_m: number;
  dist_to_green_m: number;
  albedo_proxy: number;
  baseline_lst: number;
  predicted_lst: number;
  ward_name: string;
}

export interface InterventionPlanItem {
  type: string; // 'tree_canopy' | 'cool_roof' | 'green_roof' | 'water_feature'
  ward: string;
  cellId: string;
  reduction: number;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM';
}

/**
 * Explains why a specific grid cell represents a thermal hotspot.
 */
export async function explainHotspot(properties: CellProperties): Promise<string> {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  const prompt = `You are an expert satellite meteorologist and climate scientist from ISRO's Earth Observation team. 
Explain why this urban grid cell in ${properties.ward_name} is experiencing heat stress.
Cell properties:
- Land Surface Temp: ${properties.baseline_lst}°C
- Normalized Difference Vegetation Index (NDVI): ${properties.ndvi} (0-1 scale)
- Impervious Surface Pct: ${properties.impervious_pct}%
- Building Density: ${properties.building_density} (0-1 scale)
- Distance to Water: ${properties.dist_to_water_m}m
- Distance to Parks: ${properties.dist_to_green_m}m
- Albedo Proxy: ${properties.albedo_proxy}

Provide a concise 2-3 sentence explanation focusing on the physical dynamics (e.g. low albedo, thermal mass, lack of transpirational cooling, or urban canyon trapping). Keep it technical, professional, and readable.`;

  if (apiKey) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
          'anthropic-dangerous-connect-to-other-origins': 'true' // if using client-side directly
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 300,
          messages: [{ role: 'user', content: prompt }]
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.content && data.content[0] && data.content[0].text) {
          return data.content[0].text.trim();
        }
      }
    } catch (e) {
      console.warn('Anthropic API request failed, falling back to local scientist template.', e);
    }
  }

  // Physics-informed template generator fallback
  const lst = properties.baseline_lst;
  const ndvi = properties.ndvi;
  const imp = properties.impervious_pct;
  const green = properties.dist_to_green_m;
  const water = properties.dist_to_water_m;
  const albedo = properties.albedo_proxy;
  const ward = properties.ward_name;

  let primaryFactor = "";
  let dynamicsExplanation = "";

  if (imp > 75 && ndvi < 0.15) {
    primaryFactor = "dense urban structures and a stark lack of vegetation";
    dynamicsExplanation = `With ${imp}% impervious surfaces and an NDVI of just ${ndvi}, there is virtually no evapotranspiration. High-thermal-mass building materials absorb incoming solar radiation, driving temperatures to ${lst}°C.`;
  } else if (green > 1500 && ndvi < 0.25) {
    primaryFactor = "vegetation deficit and distance from green space buffer zones";
    dynamicsExplanation = `This cell is isolated from urban forest cooling rings, located ${green}m away from the nearest park. Without canopy shade and moisture release, the surface exhibits standard microclimate trapping.`;
  } else if (water > 2000 && imp > 60) {
    primaryFactor = "limited moisture access and dry soil-air interfaces";
    dynamicsExplanation = `Positioned ${water}m from the nearest water body, the cell lacks the cooling influence of evaporative winds. High impervious density further locks in heat without water-absorbent buffers.`;
  } else if (albedo < 0.15) {
    primaryFactor = "low surface albedo and building solar absorption";
    dynamicsExplanation = `The low albedo of ${albedo} indicates dark roofing and asphalt surfaces that absorb over 85% of solar radiation. This thermal load pushes temperatures up to ${lst}°C.`;
  } else {
    primaryFactor = "elevated structural density and lack of cool wind pathways";
    dynamicsExplanation = `The building density of ${properties.building_density} restricts local ventilation, trapping warm air in the urban boundary layer. Lack of parks and water within immediate proximity compound this effect.`;
  }

  return `Thermal stress analysis for ${ward} indicates a hotspot at ${lst}°C. This is primarily driven by ${primaryFactor}. ${dynamicsExplanation} Strategic intervention is recommended to mitigate the local microclimate intensity.`;
}

/**
 * Explains how the suggested intervention plan mitigates heat stress.
 */
export async function explainIntervention(plan: InterventionPlanItem[]): Promise<string> {
  if (plan.length === 0) {
    return "No active scenario selection. Select hotspot cells on the map to run the optimization model.";
  }

  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  const uniqueWards = Array.from(new Set(plan.map(p => p.ward)));
  const totalReduction = plan.reduce((sum, p) => sum + p.reduction, 0);
  const avgReduction = totalReduction / plan.length;
  const planSummary = plan.slice(0, 5).map(p => `- Cell in ${p.ward}: Apply ${p.type.replace('_', ' ')} (Est: -${p.reduction.toFixed(1)}°C)`).join('\n');

  const prompt = `You are an urban planner and climate mitigation consultant.
Explain how this cooling intervention plan reduces the urban heat island (UHI) effect.
Plan Overview:
- Target Wards: ${uniqueWards.join(', ')}
- Total optimized cells: ${plan.length}
- Average cell-level LST reduction: -${avgReduction.toFixed(2)}°C
Top recommendations:
${planSummary}

Provide a concise 2-3 sentence scientific justification of why these combined interventions (e.g. albedo reflection, shade canopy, or water features) create systemic cooling in these wards. Keep it professional.`;

  if (apiKey) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
          'anthropic-dangerous-connect-to-other-origins': 'true'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 300,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.content && data.content[0] && data.content[0].text) {
          return data.content[0].text.trim();
        }
      }
    } catch (e) {
      console.warn('Anthropic API request failed, falling back to local plan template.', e);
    }
  }

  // Fallback template
  const treeCount = plan.filter(p => p.type === 'tree_canopy').length;
  const coolCount = plan.filter(p => p.type === 'cool_roof').length;
  const greenCount = plan.filter(p => p.type === 'green_roof').length;
  const waterCount = plan.filter(p => p.type === 'water_feature').length;

  const strategies = [];
  if (treeCount > 0) strategies.push("urban canopy shading to block solar radiation and promote latent heat loss via transpiration");
  if (coolCount > 0) strategies.push("high-albedo roof resurfacing to reflect solar energy before it converts to sensible surface heat");
  if (greenCount > 0) strategies.push("green roofs to add insulation and vegetative cooling on horizontal concrete surfaces");
  if (waterCount > 0) strategies.push("water micro-features to trigger localized evaporative cooling within active wind channels");

  const primaryStrategy = strategies.length > 0 ? strategies.join(', and ') : "standard heat mitigation steps";

  return `The optimization model prescribes a tailored strategy utilizing ${primaryStrategy}. This multi-faceted approach directly offsets urban thermal mass absorption in ${uniqueWards.slice(0, 3).join(', ')}. By tackling both solar gain and latent heat deficits, the plan is projected to yield an average cooling impact of -${avgReduction.toFixed(1)}°C per targeted cell, significantly lowering local heat vulnerability indices.`;
}
