-- ========================================================
-- Resort360: Expanded Schema (Phases 3, 4, 5, 6)
-- Sundarbans Resort Management System
-- ========================================================

-- 1. Suppliers (Phase 5)
CREATE TABLE IF NOT EXISTS suppliers (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(150),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    category VARCHAR(100) DEFAULT 'General Supplies',
    balance NUMERIC(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Inventory Items (Phase 4)
CREATE TABLE IF NOT EXISTS inventory_items (
    id BIGSERIAL PRIMARY KEY,
    item_code VARCHAR(50) UNIQUE,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    quantity NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
    min_stock_alert NUMERIC(10,2) NOT NULL DEFAULT 5,
    cost_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    supplier_id BIGINT REFERENCES suppliers(id) ON DELETE SET NULL,
    last_restocked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Inventory Stock Logs (Phase 4)
CREATE TABLE IF NOT EXISTS inventory_logs (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    change_type VARCHAR(20) NOT NULL CHECK (change_type IN ('in', 'out', 'adjustment', 'waste')),
    quantity NUMERIC(10,2) NOT NULL,
    unit_price NUMERIC(12,2) DEFAULT 0,
    notes TEXT,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Restaurant & POS Items (Phase 5)
CREATE TABLE IF NOT EXISTS pos_items (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    image_url TEXT,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. POS Orders (Phase 5)
CREATE TABLE IF NOT EXISTS pos_orders (
    id BIGSERIAL PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(150) DEFAULT 'Walk-in Guest',
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    room_number VARCHAR(30),
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'charged_to_room', 'unpaid')),
    payment_method VARCHAR(50) DEFAULT 'cash',
    status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'preparing', 'completed', 'cancelled')),
    notes TEXT,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. POS Order Items (Phase 5)
CREATE TABLE IF NOT EXISTS pos_order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES pos_orders(id) ON DELETE CASCADE,
    pos_item_id BIGINT REFERENCES pos_items(id) ON DELETE SET NULL,
    item_name VARCHAR(150) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL,
    total_price NUMERIC(12,2) NOT NULL
);

-- 7. Gemini AI Conversations & Insights (Phase 6)
CREATE TABLE IF NOT EXISTS ai_conversations (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    prompt TEXT NOT NULL,
    response TEXT NOT NULL,
    feature_type VARCHAR(50) NOT NULL DEFAULT 'assistant',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ========================================================
-- Seed Initial Data
-- ========================================================

-- Suppliers
INSERT INTO suppliers (name, contact_person, phone, email, address, category, balance)
VALUES
    ('Sundarbans Fresh Seafood', 'Rafiqul Islam', '+8801711223344', 'rafiq@mangrovesupply.bd', 'Mongla Port Road, Bagerhat', 'Fresh Fish & Seafood', 0),
    ('Khulna Hospitality Linens', 'Shah Alam', '+8801819334455', 'alam@khulnahospitality.com', 'KDA Avenue, Khulna', 'Bedding & Housekeeping', 0),
    ('Mangrove Agro & Groceries', 'Mahbubur Rahman', '+8801912445566', 'orders@mangroveagro.com', 'Shibbari More, Khulna', 'Food & Beverage', 0)
ON CONFLICT DO NOTHING;

-- Inventory Items
INSERT INTO inventory_items (item_code, name, category, quantity, unit, min_stock_alert, cost_price)
VALUES
    ('INV-LIN-001', 'King Bed Sheet Set (Cotton)', 'Housekeeping', 45, 'sets', 10, 850.00),
    ('INV-LIN-002', 'Premium Bath Towel (White)', 'Housekeeping', 80, 'pcs', 20, 350.00),
    ('INV-TOI-001', 'Eco Toiletries Welcome Kit', 'Toiletries', 150, 'kits', 30, 120.00),
    ('INV-FNB-001', 'Sundarbans Natural Pure Honey (500g)', 'Food & Beverage', 35, 'jars', 10, 450.00),
    ('INV-FNB-002', 'Premium Nazirshail Rice (50kg)', 'Food & Beverage', 12, 'bags', 3, 3800.00),
    ('INV-FNB-003', 'Mineral Water (1.5L x 12 Case)', 'Beverages', 60, 'cases', 15, 240.00),
    ('INV-CLN-001', 'Disinfectant Surface Cleaner (5L)', 'Cleaning', 18, 'cans', 5, 650.00)
ON CONFLICT DO NOTHING;

-- POS Menu Items
INSERT INTO pos_items (name, category, price, is_available, description)
VALUES
    ('Sundarbans Fresh Bhetki Fry', 'Sundarbans Specials', 450.00, true, 'Freshly caught coastal Bhetki fish fried with secret local spices.'),
    ('Padma / Meghna Hilsa Mustard Curry', 'Sundarbans Specials', 650.00, true, 'Authentic Shorshe Ilish served with steamed rice.'),
    ('Royal Bengal Crab Masala', 'Seafood', 550.00, true, 'Spicy coastal crab prepared in traditional mangrove style.'),
    ('Forest Honey Glazed Chicken BBQ', 'Dinner & BBQ', 480.00, true, 'Tender chicken marinated in pure Sundarbans wild honey & spices.'),
    ('Special Dum Biryani (Mutton)', 'Main Course', 420.00, true, 'Fragrant aromatic kacchi biryani served with boiled egg & salad.'),
    ('Sundarbans Raw Honey Masala Tea', 'Beverages', 90.00, true, 'Warm brewed tea sweetened with organic Sundarbans forest honey.'),
    ('Fresh Green Coconut Water', 'Beverages', 100.00, true, 'Pure sweet tender green coconut from coastal groves.'),
    ('Buffet Breakfast Platter', 'Breakfast', 350.00, true, 'Paratha, luchi, daal, scrambled eggs, halwa, seasonal fruits & tea.')
ON CONFLICT DO NOTHING;

-- Employees (Initial Staff)
INSERT INTO employees (name, phone, designation, monthly_salary, joining_date, status)
VALUES
    ('Abdur Rahim', '+8801700112233', 'General Manager', 45000.00, '2024-01-01', 'active'),
    ('Farhana Sultana', '+8801800223344', 'Front Desk Officer', 22000.00, '2024-02-15', 'active'),
    ('Chef Mizanur Rahman', '+8801900334455', 'Head Chef', 35000.00, '2024-01-10', 'active'),
    ('Kamal Hossain', '+8801600445566', 'Housekeeping Supervisor', 18000.00, '2024-03-01', 'active'),
    ('Tareq Mahmud', '+8801500556677', 'Boat & Safari Guide', 20000.00, '2024-02-01', 'active')
ON CONFLICT DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_category ON inventory_items (category);
CREATE INDEX IF NOT EXISTS idx_pos_orders_booking ON pos_orders (booking_id);
CREATE INDEX IF NOT EXISTS idx_pos_orders_date ON pos_orders (created_at);
CREATE INDEX IF NOT EXISTS idx_pos_order_items_order ON pos_order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations (user_id);
