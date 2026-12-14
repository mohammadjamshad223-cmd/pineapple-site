-- Starting data, taken from the live site (src/Services.jsx) and the client's upsell brief.
-- PLACEHOLDERS to confirm with the client before launch:
--   * capacity (cars at once) and every duration_min below
--   * Promo Package = the site's "$499 Polish + 10-Year Ceramic Coating Special" (assumed; confirm)

INSERT INTO locations (id, name, address, timezone, capacity, slot_minutes, lead_minutes, horizon_days, active) VALUES
  ('tidwell',  'North Houston', '314 W Tidwell Rd, Houston, TX 77091',   'America/Chicago', 0, 15, 0, 60, 1),
  ('shepherd', 'Montrose',      '3603 S Shepherd Dr, Houston, TX 77098', 'America/Chicago', 0, 15, 0, 60, 1);

-- Open 7 days, 8:30–7:30 (per the site).
INSERT INTO opening_hours (location_id, weekday, opens, closes) VALUES
  ('tidwell', 0, '08:30', '19:30'), ('tidwell', 1, '08:30', '19:30'), ('tidwell', 2, '08:30', '19:30'),
  ('tidwell', 3, '08:30', '19:30'), ('tidwell', 4, '08:30', '19:30'), ('tidwell', 5, '08:30', '19:30'),
  ('tidwell', 6, '08:30', '19:30'),
  ('shepherd', 0, '08:30', '19:30'), ('shepherd', 1, '08:30', '19:30'), ('shepherd', 2, '08:30', '19:30'),
  ('shepherd', 3, '08:30', '19:30'), ('shepherd', 4, '08:30', '19:30'), ('shepherd', 5, '08:30', '19:30'),
  ('shepherd', 6, '08:30', '19:30');

INSERT INTO items (id, kind, category, name, description, exclusive_group, tier_rank, addable, duration_min, sort, active) VALUES
  -- Wash / detail ladder: each tier upgrades to the next.
  ('exterior',      'package', 'wash', 'Exterior Only',         'Hand wash & dry, spot-free rinse, door jambs, tire shine', 'wash', 1, 0, 30, 10, 1),
  ('starter',       'package', 'wash', 'The Starter',           'Exterior wash plus interior vacuum, windows in & out, dash and console wipe-down', 'wash', 2, 0, 45, 20, 1),
  ('deluxe',        'package', 'wash', 'Deluxe',                'Deep interior wipe-down of dash, doors and seats, plus trim dressing', 'wash', 3, 0, 60, 30, 1),
  ('executive',     'package', 'wash', 'The Executive',         'Full interior + exterior detail with sealant wax and leather conditioning', 'wash', 4, 0, 90, 40, 1),
  ('detail_clean',  'package', 'wash', 'Detail Clean Package',  'Our deepest full detail: clay bar, engine clean, headliner, interior shampoo & conditioning', 'wash', 5, 0, 240, 50, 1),
  -- Protection & styling (bookable alone, or added to a wash).
  ('carbon_tint',   'package', 'tint',    'Carbon Window Tint',  'Carbon film window tint', 'tint', 1, 1, 120, 60, 1),
  ('nano_ceramic',  'package', 'ceramic', 'Nano Ceramic',        'Entry ceramic protection: gloss and water beading', 'ceramic', 1, 1, 180, 70, 1),
  ('ceramic',       'package', 'ceramic', 'Ceramic Coating',     'Professional ceramic coating: extreme gloss, hydrophobic and UV protection', 'ceramic', 2, 1, 360, 80, 1),
  ('promo_package', 'package', 'ceramic', 'Polish + Ceramic Coating Special', '1-step machine polish + 10-year ceramic coating, with clay bar decontamination', 'ceramic', 3, 1, 480, 90, 1),
  -- Small add-ons.
  ('tire_shine',        'addon', 'extra', 'Tire Shine',                     NULL, NULL, NULL, 0, 5,  100, 1),
  ('vacuum_carpet',     'addon', 'extra', 'Vacuum Carpet Floors',           NULL, NULL, NULL, 0, 10, 110, 1),
  ('wheel_detail',      'addon', 'extra', 'Full Wheel Detail',              NULL, NULL, NULL, 0, 20, 120, 1),
  ('engine_bay',        'addon', 'extra', 'Engine Bay Wash',                NULL, NULL, NULL, 0, 20, 130, 1),
  ('leather_condition', 'addon', 'extra', 'Leather Conditioning',           NULL, NULL, NULL, 0, 20, 140, 1),
  ('pet_hair',          'addon', 'extra', 'Pet Hair Removal',               NULL, NULL, NULL, 0, 30, 150, 1),
  ('clay_bar',          'addon', 'extra', 'Clay Bar Treatment',             'Removes embedded contamination before protection', NULL, NULL, 0, 45, 160, 1),
  ('headlight_restore', 'addon', 'extra', 'Headlight Restoration',          NULL, NULL, NULL, 0, 45, 170, 1),
  ('interior_shampoo',  'addon', 'extra', 'Interior Shampoo & Extraction',  'Hot-water extraction for carpet and cloth seats', NULL, NULL, 0, 60, 180, 1);

INSERT INTO item_prices (item_id, vehicle_size, price_cents) VALUES
  ('exterior', 'sedan', 1499),  ('exterior', 'suv', 2499),  ('exterior', 'truck', 3499),
  ('starter', 'sedan', 3499),   ('starter', 'suv', 4499),   ('starter', 'truck', 5499),
  ('deluxe', 'sedan', 5999),    ('deluxe', 'suv', 6999),    ('deluxe', 'truck', 7999),
  ('executive', 'sedan', 7999), ('executive', 'suv', 8999), ('executive', 'truck', 9999),
  ('detail_clean', 'sedan', 24999), ('detail_clean', 'suv', 27999), ('detail_clean', 'truck', 30999),
  ('carbon_tint', 'sedan', 19999),  ('carbon_tint', 'suv', 19999),  ('carbon_tint', 'truck', 19999),
  ('nano_ceramic', 'sedan', 29999), ('nano_ceramic', 'suv', 29999), ('nano_ceramic', 'truck', 29999),
  ('ceramic', 'sedan', 39999),      ('ceramic', 'suv', 42499),      ('ceramic', 'truck', 44999),
  ('promo_package', 'sedan', 49999), ('promo_package', 'suv', 49999), ('promo_package', 'truck', 49999),
  ('tire_shine', 'sedan', 499),        ('tire_shine', 'suv', 499),        ('tire_shine', 'truck', 499),
  ('vacuum_carpet', 'sedan', 799),     ('vacuum_carpet', 'suv', 799),     ('vacuum_carpet', 'truck', 799),
  ('wheel_detail', 'sedan', 2000),     ('wheel_detail', 'suv', 2000),     ('wheel_detail', 'truck', 2000),
  ('engine_bay', 'sedan', 2500),       ('engine_bay', 'suv', 2500),       ('engine_bay', 'truck', 2500),
  ('leather_condition', 'sedan', 3500), ('leather_condition', 'suv', 3500), ('leather_condition', 'truck', 3500),
  ('pet_hair', 'sedan', 4000),         ('pet_hair', 'suv', 4000),         ('pet_hair', 'truck', 4000),
  ('clay_bar', 'sedan', 6000),         ('clay_bar', 'suv', 8000),         ('clay_bar', 'truck', 10000),
  ('headlight_restore', 'sedan', 8000), ('headlight_restore', 'suv', 8000), ('headlight_restore', 'truck', 8000),
  ('interior_shampoo', 'sedan', 10000), ('interior_shampoo', 'suv', 10000), ('interior_shampoo', 'truck', 10000);

-- What each wash tier already covers (from the package highlights on the site).
INSERT INTO item_includes (item_id, included_item_id) VALUES
  ('exterior', 'tire_shine'),
  ('starter', 'tire_shine'), ('starter', 'vacuum_carpet'),
  ('deluxe', 'tire_shine'), ('deluxe', 'vacuum_carpet'),
  ('executive', 'tire_shine'), ('executive', 'vacuum_carpet'), ('executive', 'leather_condition'),
  ('promo_package', 'clay_bar'),
  ('detail_clean', 'tire_shine'), ('detail_clean', 'vacuum_carpet'), ('detail_clean', 'leather_condition'),
  ('detail_clean', 'engine_bay'), ('detail_clean', 'clay_bar'), ('detail_clean', 'interior_shampoo');

INSERT INTO upsell_offers (trigger_item_id, offer_item_id, kind, priority) VALUES
  -- Next tier up, never more than one.
  ('exterior', 'starter', 'upgrade', 0),
  ('starter', 'deluxe', 'upgrade', 0),
  ('deluxe', 'executive', 'upgrade', 0),
  ('executive', 'detail_clean', 'upgrade', 0),
  ('nano_ceramic', 'ceramic', 'upgrade', 0),
  ('ceramic', 'promo_package', 'upgrade', 0),
  -- Pair protection with washes on the add-on screen.
  ('exterior', 'nano_ceramic', 'featured', 0), ('exterior', 'carbon_tint', 'featured', 1),
  ('starter', 'nano_ceramic', 'featured', 0),  ('starter', 'carbon_tint', 'featured', 1),
  ('deluxe', 'nano_ceramic', 'featured', 0),   ('deluxe', 'carbon_tint', 'featured', 1),
  ('executive', 'ceramic', 'featured', 0),     ('executive', 'carbon_tint', 'featured', 1),
  ('detail_clean', 'ceramic', 'featured', 0),  ('detail_clean', 'carbon_tint', 'featured', 1),
  ('carbon_tint', 'nano_ceramic', 'featured', 0),
  ('nano_ceramic', 'clay_bar', 'featured', 0), ('nano_ceramic', 'carbon_tint', 'featured', 1),
  ('ceramic', 'carbon_tint', 'featured', 0);

INSERT INTO settings (k, v) VALUES
  ('booking_enabled', '1'),          -- master switch: 0 sends customers to the fallback request form
  ('deposit_percent', '10'),
  ('hold_minutes', '35'),            -- slot hold while paying; Stripe sessions expire at 30, +5 for the webhook
  ('start_until_close', '1'),       -- every 15-min start 8:30–7:30 regardless of job length
  ('balance_policy', 'The remaining balance is paid at your appointment.');

-- Membership plans (from the Memberships page). Stripe Prices are created by tools/setup-memberships.php.
INSERT INTO membership_plans (id, name, note, price_cents, sort, active) VALUES
  ('sedan', 'Sedans',              'Compact cars, coupes & hatchbacks',        6999, 10, 1),
  ('suv',   'Mid-Size SUVs',       'Crossovers, mid-size SUVs & small vans',   7999, 20, 1),
  ('truck', 'Trucks & Large SUVs', 'Full-size SUVs, trucks & lifted vehicles', 8999, 30, 1);
