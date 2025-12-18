import React, { useState, useEffect } from 'react';
import IsometricHouseViewer from './components/IsometricHouseViewer';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

function App() {
  const [states, setStates] = useState([]);
  const [selectedState, setSelectedState] = useState('CA');
  const [houseConfig, setHouseConfig] = useState(null);
  const [adjustedConfig, setAdjustedConfig] = useState(null);
  const [costEstimate, setCostEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adjustments, setAdjustments] = useState([]);

  // Design parameters
  const [design, setDesign] = useState({
    style: 'modern',
    squareFootage: 2400,
    stories: 2,
    bedrooms: 3,
    bathrooms: 2,
    wallHeight: 10,
    wallThickness: 6,
    roofPitch: 4,
    foundationDepth: 18
  });

  // Fetch available states on mount
  useEffect(() => {
    fetchStates();
  }, []);

  // Update house when design or state changes
  useEffect(() => {
    if (selectedState) {
      updateHouse();
    }
  }, [design, selectedState]);

  const fetchStates = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/states`);
      const data = await response.json();
      setStates(data);
    } catch (err) {
      console.error('Error fetching states:', err);
      setError('Failed to load states');
    }
  };

  const updateHouse = async () => {
    setLoading(true);
    setError(null);

    try {
      // 1. Adjust design for building codes
      const adjustResponse = await fetch(`${API_BASE_URL}/adjust-design`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stateCode: selectedState,
          design: design
        })
      });

      if (!adjustResponse.ok) {
        throw new Error('Failed to adjust design');
      }

      const adjustData = await adjustResponse.json();
      setAdjustedConfig(adjustData.adjustedDesign);
      setAdjustments(adjustData.changes || []);

      // 2. Get cost estimate
      const costResponse = await fetch(`${API_BASE_URL}/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          squareFootage: adjustData.adjustedDesign.squareFootage || design.squareFootage,
          style: design.style,
          stateCode: selectedState
        })
      });

      if (!costResponse.ok) {
        throw new Error('Failed to get cost estimate');
      }

      const costData = await costResponse.json();
      setCostEstimate(costData);

      // 3. Build house configuration for 3D viewer
      const finalConfig = {
        ...design,
        ...adjustData.adjustedDesign,
        components: {
          wallPath: `./public/assets/components/${design.style}/walls/wall-white.svg`,
          windowPath: `./public/assets/components/${design.style}/windows/window-large.svg`,
          doorPath: `./public/assets/components/${design.style}/doors/door-front.svg`,
          roofPath: `./public/assets/components/${design.style}/roofs/roof-flat.svg`
        }
      };

      setHouseConfig(finalConfig);

    } catch (err) {
      console.error('Error updating house:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleParameterChange = (param, value) => {
    setDesign(prev => ({
      ...prev,
      [param]: parseFloat(value) || value
    }));
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="app-container">
      {/* Left Panel - Controls */}
      <div className="control-panel">
        <div className="panel-header">
          <h1>🏡 HomeBuilder</h1>
          <p>AI-Powered House Design</p>
        </div>

        {/* State Selection */}
        <div className="control-section">
          <label className="control-label">State</label>
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="control-select"
          >
            {states.map(state => (
              <option key={state.code} value={state.code}>
                {state.name}
              </option>
            ))}
          </select>
        </div>

        {/* Style Selection */}
        <div className="control-section">
          <label className="control-label">Architectural Style</label>
          <select
            value={design.style}
            onChange={(e) => handleParameterChange('style', e.target.value)}
            className="control-select"
          >
            <option value="modern">Modern</option>
            <option value="craftsman">Craftsman</option>
            <option value="ranch">Ranch</option>
            <option value="contemporary">Contemporary</option>
          </select>
        </div>

        {/* Square Footage */}
        <div className="control-section">
          <label className="control-label">
            Square Footage: {design.squareFootage} sq ft
          </label>
          <input
            type="range"
            min="800"
            max="8000"
            step="100"
            value={design.squareFootage}
            onChange={(e) => handleParameterChange('squareFootage', e.target.value)}
            className="control-slider"
          />
        </div>

        {/* Stories */}
        <div className="control-section">
          <label className="control-label">
            Stories: {design.stories}
          </label>
          <input
            type="range"
            min="1"
            max="3"
            step="1"
            value={design.stories}
            onChange={(e) => handleParameterChange('stories', e.target.value)}
            className="control-slider"
          />
        </div>

        {/* Bedrooms */}
        <div className="control-section">
          <label className="control-label">
            Bedrooms: {design.bedrooms}
          </label>
          <input
            type="range"
            min="1"
            max="6"
            step="1"
            value={design.bedrooms}
            onChange={(e) => handleParameterChange('bedrooms', e.target.value)}
            className="control-slider"
          />
        </div>

        {/* Bathrooms */}
        <div className="control-section">
          <label className="control-label">
            Bathrooms: {design.bathrooms}
          </label>
          <input
            type="range"
            min="1"
            max="5"
            step="0.5"
            value={design.bathrooms}
            onChange={(e) => handleParameterChange('bathrooms', e.target.value)}
            className="control-slider"
          />
        </div>

        {/* Building Code Adjustments */}
        {adjustments.length > 0 && (
          <div className="adjustments-section">
            <h3>⚠️ Building Code Adjustments</h3>
            {adjustments.map((adj, idx) => (
              <div key={idx} className="adjustment-item">
                <strong>{adj.parameter}:</strong>
                <br />
                {adj.originalValue} → {adj.adjustedValue} {adj.unit}
                <br />
                <small>{adj.reason}</small>
              </div>
            ))}
          </div>
        )}

        {/* Cost Estimate */}
        {costEstimate && (
          <div className="cost-section">
            <h3>💰 Cost Estimate</h3>
            <div className="cost-total">
              {formatCurrency(costEstimate.estimatedCost.total)}
            </div>
            <div className="cost-range">
              Range: {formatCurrency(costEstimate.estimatedCost.range.low)} - {formatCurrency(costEstimate.estimatedCost.range.high)}
            </div>
            <div className="cost-breakdown">
              <div className="cost-item">
                <span>Materials:</span>
                <span>{formatCurrency(costEstimate.breakdown.materials)}</span>
              </div>
              <div className="cost-item">
                <span>Labor:</span>
                <span>{formatCurrency(costEstimate.breakdown.labor)}</span>
              </div>
              <div className="cost-item">
                <span>Soft Costs:</span>
                <span>{formatCurrency(costEstimate.breakdown.softCosts)}</span>
              </div>
            </div>
            <div className="cost-disclaimer">
              <small>{costEstimate.disclaimer}</small>
            </div>
          </div>
        )}

        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}
      </div>

      {/* Right Panel - 3D Viewer */}
      <div className="viewer-panel">
        {loading && (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <p>Updating house...</p>
          </div>
        )}
        
        {houseConfig && (
          <IsometricHouseViewer
            config={houseConfig}
            style={design.style}
            onLoad={() => console.log('House loaded')}
            onError={(err) => setError(err.message)}
          />
        )}

        <div className="viewer-info">
          <div className="info-badge">
            <strong>{design.style.charAt(0).toUpperCase() + design.style.slice(1)}</strong>
            {' • '}
            {design.squareFootage} sq ft
            {' • '}
            {design.stories} {design.stories === 1 ? 'Story' : 'Stories'}
          </div>
          <div className="viewer-controls-hint">
            🖱️ Click and drag to rotate • Touch-friendly
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
