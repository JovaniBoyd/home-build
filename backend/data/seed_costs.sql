-- Base construction costs per style (standard quality only)
INSERT INTO base_construction_costs (style, quality_level, cost_per_sqft) VALUES
('modern', 'standard', 275),
('craftsman', 'standard', 250),
('ranch', 'standard', 200),
('contemporary', 'standard', 290);

-- State cost multipliers (labor + materials combined into one)
INSERT INTO state_cost_multipliers (state_id, labor_multiplier, material_multiplier, notes) VALUES
(1, 1.5, 1.3, 'California - High cost of living, strict codes'),
(2, 1.2, 1.1, 'Florida - Moderate costs, hurricane requirements'),
(3, 1.0, 1.0, 'Minnesota - Baseline (national average)'),
(4, 0.9, 0.95, 'Texas - Lower costs, less regulation'),
(5, 1.4, 1.2, 'New York - High urban costs');