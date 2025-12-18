const express = require('express');
const router = express.Router();
const { adjustDesign } = require('../services/adjustmentEngine');
const { calculateCost } = require('../services/costCalculator');

// POST /api/adjust-design
router.post('/adjust-design', async (req, res) => {
  try {
    const { stateCode, design } = req.body;

    if (!stateCode || !design) {
      return res.status(400).json({ 
        error: 'Missing required fields: stateCode and design' 
      });
    }

    const result = await adjustDesign(design, stateCode);
    res.json(result);

  } catch (error) {
    console.error('Error adjusting design:', error);
    res.status(500).json({ 
      error: 'Failed to adjust design',
      message: error.message 
    });
  }
});
// Cost Estimate Endpoint
router.post('/estimate', async (req, res) => {
  try {
    const { squareFootage, style, stateCode } = req.body;

    if (!squareFootage || !style || !stateCode) {
      return res.status(400).json({ 
        error: 'Missing required fields: squareFootage, style, and stateCode' 
      });
    }

    const estimate = await calculateCost(squareFootage, style, stateCode);
    res.json(estimate);

  } catch (error) {
    console.error('Error calculating estimate:', error);
    res.status(500).json({ 
      error: 'Failed to calculate estimate',
      message: error.message 
    });
  }
});

module.exports = router;