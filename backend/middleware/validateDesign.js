const VALID_RANGES = {
  squareFootage: { min: 800, max: 8000 },
  stories: { min: 1, max: 3 },
  bedrooms: { min: 1, max: 6 },
  bathrooms: { min: 1, max: 5 },
  roofPitch: { min: 2, max: 12 },
  wallThickness: { min: 4, max: 12 },
  foundationDepth: { min: 12, max: 60 }
};

const VALID_STYLES = [
  'modern', 'craftsman', 'ranch', 'contemporary', 
  'farmhouse', 'colonial', 'mediterranean', 'tudor',
  'victorian', 'prairie', 'minimalist'
];

const VALID_MATERIALS = {
  walls: ['stucco', 'brick', 'siding', 'stone', 'wood', 'fiber_cement'],
  roof: ['shingles', 'metal', 'tile', 'slate']
};

function validateDesign(req, res, next) {
  const { design } = req.body;

  if (!design) {
    return res.status(400).json({ 
      error: 'Design parameters required' 
    });
  }

  const errors = [];

  // Validate numeric ranges
  Object.keys(VALID_RANGES).forEach(param => {
    if (design[param] !== undefined) {
      const value = Number(design[param]);
      const { min, max } = VALID_RANGES[param];

      if (isNaN(value)) {
        errors.push(`${param} must be a number`);
      } else if (value < min || value > max) {
        errors.push(`${param} must be between ${min} and ${max}`);
      }
    }
  });

  // Validate style
  if (design.style && !VALID_STYLES.includes(design.style)) {
    errors.push(`Invalid style. Must be one of: ${VALID_STYLES.join(', ')}`);
  }

  // Validate materials
  if (design.wallMaterial && !VALID_MATERIALS.walls.includes(design.wallMaterial)) {
    errors.push(`Invalid wall material`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Invalid design parameters',
      details: errors
    });
  }

  next();
}

module.exports = validateDesign;