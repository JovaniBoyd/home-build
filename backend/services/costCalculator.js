const pool = require('../config/database');

/**
 * Calculates construction cost estimate
 * @param {Number} squareFootage - Total square footage
 * @param {String} style - Architectural style (modern, craftsman, etc.)
 * @param {String} stateCode - Two-letter state code (e.g., "CA")
 * @returns {Object} - Cost breakdown and estimate
 */
async function calculateCost(squareFootage, style, stateCode) {
  try {
    // 1. Get base cost per square foot for this style
    const costResult = await pool.query(
      'SELECT cost_per_sqft FROM base_construction_costs WHERE style = $1 AND quality_level = $2',
      [style.toLowerCase(), 'standard']
    );

    if (costResult.rows.length === 0) {
      throw new Error(`Style "${style}" not found in cost database`);
    }

    const baseCostPerSqFt = parseFloat(costResult.rows[0].cost_per_sqft);

    // 2. Get state multipliers
    const multiplierResult = await pool.query(
      `SELECT scm.labor_multiplier, scm.material_multiplier, s.name as state_name
       FROM state_cost_multipliers scm
       JOIN states s ON scm.state_id = s.id
       WHERE s.code = $1`,
      [stateCode.toUpperCase()]
    );

    if (multiplierResult.rows.length === 0) {
      throw new Error(`State "${stateCode}" not found in cost database`);
    }

    const laborMultiplier = parseFloat(multiplierResult.rows[0].labor_multiplier);
    const materialMultiplier = parseFloat(multiplierResult.rows[0].material_multiplier);
    const stateName = multiplierResult.rows[0].state_name;

    // 3. Calculate average multiplier (since labor and materials are combined)
    const avgMultiplier = (laborMultiplier + materialMultiplier) / 2;

    // 4. Calculate costs
    const baseConstructionCost = squareFootage * baseCostPerSqFt;
    const stateAdjustedCost = baseConstructionCost * avgMultiplier;
    
    // Add soft costs (permits, design fees, etc.) - typically 15-20%
    const softCostsPercentage = 0.18;
    const softCosts = stateAdjustedCost * softCostsPercentage;
    
    const totalCost = stateAdjustedCost + softCosts;

    // 5. Calculate breakdown
    const materialsEstimate = stateAdjustedCost * 0.6; // ~60% materials
    const laborEstimate = stateAdjustedCost * 0.4;     // ~40% labor

    // 6. Return detailed estimate
    return {
      squareFootage: squareFootage,
      style: style,
      state: stateCode,
      stateName: stateName,
      baseCostPerSqFt: baseCostPerSqFt,
      stateMultiplier: avgMultiplier,
      estimatedCost: {
        construction: Math.round(stateAdjustedCost),
        softCosts: Math.round(softCosts),
        total: Math.round(totalCost),
        perSquareFoot: Math.round(totalCost / squareFootage),
        range: {
          low: Math.round(totalCost * 0.85),  // -15%
          high: Math.round(totalCost * 1.15)  // +15%
        }
      },
      breakdown: {
        materials: Math.round(materialsEstimate),
        labor: Math.round(laborEstimate),
        softCosts: Math.round(softCosts)
      },
      disclaimer: 'Estimate only. Actual costs vary based on site conditions, local codes, and contractor pricing.'
    };

  } catch (error) {
    console.error('Error calculating cost:', error);
    throw error;
  }
}

module.exports = { calculateCost };