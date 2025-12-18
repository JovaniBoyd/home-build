-- Core state information
CREATE TABLE states (
    id SERIAL PRIMARY KEY,
    code VARCHAR(2) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    irc_version VARCHAR(10) NOT NULL,
    climate_zone VARCHAR(20),
    seismic_zone VARCHAR(10),
    wind_zone VARCHAR(10),
    snow_load INTEGER,
    frost_depth INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Building code requirements
CREATE TABLE building_rules (
    id SERIAL PRIMARY KEY,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    rule_category VARCHAR(50) NOT NULL,
    rule_type VARCHAR(100) NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20),
    is_minimum BOOLEAN DEFAULT TRUE,
    source VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_rule UNIQUE(state_id, rule_type)
);

-- Setback requirements
CREATE TABLE setback_requirements (
    id SERIAL PRIMARY KEY,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    zone_type VARCHAR(50) DEFAULT 'suburban',
    front_setback DECIMAL(5,2),
    rear_setback DECIMAL(5,2),
    side_setback DECIMAL(5,2),
    unit VARCHAR(10) DEFAULT 'feet',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- State amendments to IRC
CREATE TABLE state_amendments (
    id SERIAL PRIMARY KEY,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    irc_section VARCHAR(50),
    original_requirement TEXT,
    amended_requirement TEXT,
    effective_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Component costs
CREATE TABLE component_costs (
    id SERIAL PRIMARY KEY,
    style VARCHAR(50) NOT NULL,
    component_type VARCHAR(50) NOT NULL,
    component_name VARCHAR(100) NOT NULL,
    unit_cost DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    notes TEXT,
    last_updated DATE DEFAULT CURRENT_DATE,
    CONSTRAINT unique_component UNIQUE(style, component_type, component_name)
);

-- State cost multipliers
CREATE TABLE state_cost_multipliers (
    id SERIAL PRIMARY KEY,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    labor_multiplier DECIMAL(4,2) DEFAULT 1.0,
    material_multiplier DECIMAL(4,2) DEFAULT 1.0,
    notes TEXT,
    last_updated DATE DEFAULT CURRENT_DATE,
    CONSTRAINT unique_state_multiplier UNIQUE(state_id)
);

-- Base construction costs
CREATE TABLE base_construction_costs (
    id SERIAL PRIMARY KEY,
    style VARCHAR(50) NOT NULL,
    quality_level VARCHAR(20) NOT NULL,
    cost_per_sqft DECIMAL(6,2) NOT NULL,
    last_updated DATE DEFAULT CURRENT_DATE,
    CONSTRAINT unique_style_quality UNIQUE(style, quality_level)
);

-- User designs (future)
CREATE TABLE user_designs (
    id SERIAL PRIMARY KEY,
    state_id INTEGER REFERENCES states(id),
    design_name VARCHAR(255),
    parameters JSONB NOT NULL,
    adjusted_parameters JSONB,
    adjustments JSONB,
    estimated_cost DECIMAL(12,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_building_rules_state ON building_rules(state_id);
CREATE INDEX idx_building_rules_category ON building_rules(rule_category);
CREATE INDEX idx_setback_state ON setback_requirements(state_id);
CREATE INDEX idx_component_costs_style ON component_costs(style);
CREATE INDEX idx_user_designs_state ON user_designs(state_id);
CREATE INDEX idx_user_designs_created ON user_designs(created_at DESC);

-- 5 States (MVP) Seed Data

INSERT INTO states (code, name, irc_version, climate_zone, seismic_zone, wind_zone, frost_depth) VALUES
('CA', 'California', '2021', 'Zone 3', 'D2', '110 mph', 18),
('FL', 'Florida', '2020', 'Zone 1', 'A', '150 mph', 0),
('MN', 'Minnesota', '2020', 'Zone 7', 'A', '90 mph', 42),
('TX', 'Texas', '2021', 'Zone 2', 'B', '130 mph', 12),
('NY', 'New York', '2020', 'Zone 5', 'B', '115 mph', 36);

-- BUILDING RULES
-- ============================================

-- California
INSERT INTO building_rules (state_id, rule_category, rule_type, value, unit, is_minimum, source) VALUES
(1, 'dimensional', 'minimum_bedroom_size', 70, 'sq_ft', TRUE, 'IRC R304.2'),
(1, 'dimensional', 'minimum_ceiling_height', 7.5, 'feet', TRUE, 'CA amendment'),
(1, 'dimensional', 'minimum_hallway_width', 36, 'inches', TRUE, 'IRC R311.6'),
(1, 'dimensional', 'minimum_stair_width', 36, 'inches', TRUE, 'IRC R311.7.1'),
(1, 'dimensional', 'maximum_building_height', 35, 'feet', FALSE, 'Local variance'),
(1, 'structural', 'minimum_wall_thickness', 6, 'inches', TRUE, 'Seismic zone D2');

-- Florida
INSERT INTO building_rules (state_id, rule_category, rule_type, value, unit, is_minimum, source) VALUES
(2, 'dimensional', 'minimum_bedroom_size', 70, 'sq_ft', TRUE, 'IRC R304.2'),
(2, 'dimensional', 'minimum_ceiling_height', 7, 'feet', TRUE, 'IRC R305.1'),
(2, 'dimensional', 'minimum_hallway_width', 36, 'inches', TRUE, 'IRC R311.6'),
(2, 'dimensional', 'minimum_stair_width', 36, 'inches', TRUE, 'IRC R311.7.1'),
(2, 'dimensional', 'maximum_building_height', 45, 'feet', FALSE, 'Residential zones'),
(2, 'structural', 'minimum_wall_thickness', 8, 'inches', TRUE, 'Hurricane zone'),
(2, 'structural', 'minimum_roof_pitch', 6, 'ratio', TRUE, 'Wind resistance');

-- Minnesota
INSERT INTO building_rules (state_id, rule_category, rule_type, value, unit, is_minimum, source) VALUES
(3, 'dimensional', 'minimum_bedroom_size', 70, 'sq_ft', TRUE, 'IRC R304.2'),
(3, 'dimensional', 'minimum_ceiling_height', 7, 'feet', TRUE, 'IRC R305.1'),
(3, 'dimensional', 'minimum_hallway_width', 36, 'inches', TRUE, 'IRC R311.6'),
(3, 'dimensional', 'minimum_stair_width', 36, 'inches', TRUE, 'IRC R311.7.1'),
(3, 'dimensional', 'maximum_building_height', 35, 'feet', FALSE, 'Residential zones'),
(3, 'structural', 'minimum_roof_pitch', 6, 'ratio', TRUE, 'Snow load'),
(3, 'structural', 'minimum_foundation_depth', 42, 'inches', TRUE, 'Frost line');

-- Texas
INSERT INTO building_rules (state_id, rule_category, rule_type, value, unit, is_minimum, source) VALUES
(4, 'dimensional', 'minimum_bedroom_size', 70, 'sq_ft', TRUE, 'IRC R304.2'),
(4, 'dimensional', 'minimum_ceiling_height', 7, 'feet', TRUE, 'IRC R305.1'),
(4, 'dimensional', 'minimum_hallway_width', 36, 'inches', TRUE, 'IRC R311.6'),
(4, 'dimensional', 'minimum_stair_width', 36, 'inches', TRUE, 'IRC R311.7.1'),
(4, 'dimensional', 'maximum_building_height', 40, 'feet', FALSE, 'Varies by locality'),
(4, 'structural', 'minimum_wall_thickness', 6, 'inches', TRUE, 'Wind zone');

-- New York
INSERT INTO building_rules (state_id, rule_category, rule_type, value, unit, is_minimum, source) VALUES
(5, 'dimensional', 'minimum_bedroom_size', 80, 'sq_ft', TRUE, 'NYS amendment'),
(5, 'dimensional', 'minimum_ceiling_height', 8, 'feet', TRUE, 'NYS requirement'),
(5, 'dimensional', 'minimum_hallway_width', 36, 'inches', TRUE, 'IRC R311.6'),
(5, 'dimensional', 'minimum_stair_width', 36, 'inches', TRUE, 'IRC R311.7.1'),
(5, 'dimensional', 'maximum_building_height', 35, 'feet', FALSE, 'Residential zones');

-- SETBACK Requirements
INSERT INTO setback_requirements (state_id, zone_type, front_setback, rear_setback, side_setback) VALUES
(1, 'suburban', 20, 15, 5),
(2, 'suburban', 25, 10, 7.5),
(3, 'suburban', 30, 30, 10),
(4, 'suburban', 25, 10, 5),
(5, 'suburban', 25, 20, 8);

-- State AMENDMENTS
INSERT INTO state_amendments (state_id, irc_section, original_requirement, amended_requirement, effective_date) VALUES
(1, 'R302.1', 'Standard fire separation', 'Enhanced fire-resistant construction in wildfire zones', '2021-01-01'),
(2, 'R301.2.1.1', 'Standard wind resistance', 'High-velocity hurricane zones require enhanced tie-downs', '2020-12-31'),
(5, 'R304.1', '70 sq ft minimum bedroom', '80 sq ft minimum bedroom in NYC metro', '2020-01-01');



