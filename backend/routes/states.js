const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET /api/states - Get all states
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, code, name, irc_version, climate_zone, seismic_zone, wind_zone FROM states ORDER BY name'
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching states:', error);
    res.status(500).json({ 
      error: 'Failed to fetch states',
      message: error.message 
    });
  }
});

// GET /api/states/:code - Get specific state by code
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const result = await pool.query(
      'SELECT * FROM states WHERE code = $1',
      [code.toUpperCase()]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'State not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching state:', error);
    res.status(500).json({ 
      error: 'Failed to fetch state',
      message: error.message 
    });
  }
});

module.exports = router;