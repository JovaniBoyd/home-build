const pool = require('../config/database');

/**
 * Adjusts a design to meet building codes for a specific state
 * @param {Object} design - User's design parameters
 * @param {String} stateCode - Two-letter state code (e.g., "CA")
 * @returns {Object} - Adjusted design with changes tracked
 */
async function adjustDesign(design, stateCode) {
  try {
    // Get state info from DATABASE
    const stateResult = await pool.query(
      'SELECT id, code, name, climate_zone, seismic_zone, wind_zone FROM states WHERE code = $1',
      [stateCode.toUpperCase()]
    );

    if (stateResult.rows.length === 0) {
      throw new Error(`State ${stateCode} not found`);
    }

    const state = stateResult.rows[0];

    // Get building rules from DATABASE
    const rulesResult = await pool.query(
      'SELECT rule_type, value, unit, is_minimum FROM building_rules WHERE state_id = $1',
      [state.id]
    );

    const rules = rulesResult.rows;

    // Compare design against rules
    const adjustedDesign = { ...design };
    const changes = [];

    // Loop through each rule
    rules.forEach(rule => {
      // Strip "minimum_" or "maximum_" prefix from rule type
      const paramName = rule.rule_type
        .replace('minimum_', '')
        .replace('maximum_', '');

      const designValue = design[paramName];
      const requiredValue = rule.value;

      // If user provided this parameter
      if (designValue !== undefined) {
        
        // Check minimum violations
        if (rule.is_minimum && designValue < requiredValue) {
          adjustedDesign[paramName] = requiredValue;
          
          changes.push({
            parameter: paramName,
            originalValue: designValue,
            adjustedValue: requiredValue,
            unit: rule.unit,
            reason: `Increased to meet ${state.code} minimum of ${requiredValue} ${rule.unit}`
          });
        }
        // Check maximum violations
        else if (!rule.is_minimum && designValue > requiredValue) {
          adjustedDesign[paramName] = requiredValue;

          changes.push({
            parameter: paramName,
            originalValue: designValue,
            adjustedValue: requiredValue,
            unit: rule.unit,
            reason: `Decreased to meet ${state.code} maximum of ${requiredValue} ${rule.unit}`
          });
        }
      }
    });

    // Return results
    return {
      adjusted: changes.length > 0,
      state: state.code,
      stateName: state.name,
      originalDesign: design,
      adjustedDesign: adjustedDesign,
      changes: changes
    };

  } catch (error) {
    console.error('Error in adjustDesign:', error);
    throw error;
  }
}

module.exports = { adjustDesign };