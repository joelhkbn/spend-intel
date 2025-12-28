-- Spend Intel v0.2 Schema Updates

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    parent_id INTEGER REFERENCES categories(id),
    UNIQUE(name, parent_id)
);

CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    merchant VARCHAR(255),
    amount DECIMAL(12, 2) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    transaction_hash VARCHAR(64) NOT NULL,
    source VARCHAR(255) DEFAULT 'manual',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, transaction_hash)
);

-- Enhanced Rules System for v0.2
CREATE TABLE IF NOT EXISTS category_rules (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    match_type VARCHAR(20) DEFAULT 'contains', -- 'contains', 'starts_with', 'regex'
    pattern VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, pattern)
);

-- Learning Memory for v0.2
CREATE TABLE IF NOT EXISTS user_category_memory (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    description_pattern VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    UNIQUE(user_id, description_pattern)
);

-- Recurring Payments for v0.2
CREATE TABLE IF NOT EXISTS recurring_payments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    merchant VARCHAR(255) NOT NULL,
    avg_amount DECIMAL(12, 2) NOT NULL,
    frequency VARCHAR(50) DEFAULT 'monthly',
    last_charge_date DATE,
    next_expected_date DATE,
    status VARCHAR(20) DEFAULT 'detected', -- 'detected', 'confirmed', 'dismissed'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, merchant)
);

-- Insight Engine for v0.2
CREATE TABLE IF NOT EXISTS insights (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    value_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed basic categories
INSERT INTO categories (name) VALUES 
('Food & Drink'),
('Transport'),
('Entertainment'),
('Shopping'),
('Utilities'),
('Health'),
('Income'),
('Uncategorized')
ON CONFLICT DO NOTHING;
