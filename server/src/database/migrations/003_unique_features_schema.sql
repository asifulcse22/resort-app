-- ========================================================
-- Resort360: Unique 10 Features Schema
-- ========================================================

-- 1. Multi-Branch Support (Feature 9)
CREATE TABLE IF NOT EXISTS branches (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    code VARCHAR(30) UNIQUE,
    location VARCHAR(200) NOT NULL,
    contact_phone VARCHAR(30),
    email VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO branches (name, code, location, contact_phone, email)
VALUES
    ('Sundarbans Mangrove Eco Retreat', 'SND-01', 'Mongla, Bagerhat, Sundarbans', '+8801700112233', 'sundarbans@resort360.com'),
    ('Kuakata Coastal Mangrove Haven', 'KKT-02', 'Zero Point, Kuakata Beach', '+8801800223344', 'kuakata@resort360.com'),
    ('Cox''s Bazar Marine Horizon Villa', 'CXB-03', 'Marine Drive, Inani, Cox''s Bazar', '+8801900334455', 'coxsbazar@resort360.com')
ON CONFLICT (name) DO NOTHING;

-- 2. Smart Category Budgets (Feature 5)
CREATE TABLE IF NOT EXISTS category_budgets (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    budget_month DATE NOT NULL,
    budget_amount NUMERIC(12,2) NOT NULL CHECK (budget_amount > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (category_id, budget_month)
);

-- Seed initial budgets for expense categories for current month
INSERT INTO category_budgets (category_id, budget_month, budget_amount)
SELECT
    c.id,
    DATE_TRUNC('month', CURRENT_DATE)::date,
    CASE
        WHEN c.name ILIKE '%staff%' OR c.name ILIKE '%salary%' THEN 150000.00
        WHEN c.name ILIKE '%food%' OR c.name ILIKE '%grocery%' THEN 75000.00
        WHEN c.name ILIKE '%utility%' OR c.name ILIKE '%electricity%' THEN 30000.00
        WHEN c.name ILIKE '%maintenance%' THEN 25000.00
        ELSE 20000.00
    END
FROM categories c
WHERE c.type = 'expense'
ON CONFLICT DO NOTHING;

-- 3. Smart Receipt Scans (Feature 2)
CREATE TABLE IF NOT EXISTS receipt_scans (
    id BIGSERIAL PRIMARY KEY,
    merchant_name VARCHAR(150),
    receipt_date DATE DEFAULT CURRENT_DATE,
    total_amount NUMERIC(12,2) NOT NULL,
    category_name VARCHAR(100),
    account_id BIGINT REFERENCES accounts(id) ON DELETE SET NULL,
    raw_text TEXT,
    status VARCHAR(20) DEFAULT 'verified' CHECK (status IN ('pending', 'verified', 'converted_to_expense')),
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Expanded POS Items for Swimming Pool, Boat Safari, Spa (Feature 7)
INSERT INTO pos_items (name, category, price, is_available, description)
VALUES
    ('Sundarbans Mangrove Canal Boat Safari (2 Hours)', 'Boat Safari & Tours', 2500.00, true, 'Private wooden country boat cruise through quiet tidal canals with licensed guide.'),
    ('Karamjal Wildlife Day Cruise Pass (Per Person)', 'Boat Safari & Tours', 1200.00, true, 'Guided motorized launch tour to Karamjal crocodile and spotted deer sanctuary.'),
    ('Infinity Pool & Sun Lounge Day Pass (Non-resident)', 'Swimming Pool & Spa', 500.00, true, 'Access to mangrove-facing freshwater infinity pool, towel and shower.'),
    ('Sundarbans Wild Honey Detox Massage (45 mins)', 'Swimming Pool & Spa', 1800.00, true, 'Therapeutic herbal oil and organic mangrove forest honey wellness massage.'),
    ('Evening Sundarbans Live BBQ Session (Per Person)', 'Dining & BBQ', 850.00, true, 'Open-air charcoal BBQ with marinated marine catch, parathas, salad and herbal tea.'),
    ('Organic Mangrove Forest Honey Jar (500g Gift)', 'Resort Souvenirs', 650.00, true, 'Pure unprocessed natural honeycomb extract from deep Sundarbans forest.')
ON CONFLICT DO NOTHING;
