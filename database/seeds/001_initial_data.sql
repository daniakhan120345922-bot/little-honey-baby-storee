-- Seed: 001_initial_data
-- Description: Insert initial data for Little Honey Baby Store POS
-- Created: 2024-06-06

-- Insert default settings
INSERT INTO settings (setting_key, setting_value, description) VALUES
('store_name', 'Little Honey Baby Store', 'Store name'),
('store_address', '', 'Store address'),
('store_phone', '', 'Store phone number'),
('store_email', '', 'Store email'),
('tax_rate', '0', 'Default tax rate'),
('currency', 'PKR', 'Currency symbol'),
('receipt_header', 'Little Honey Baby Store', 'Receipt header'),
('receipt_footer', 'Thank you for shopping with us!', 'Receipt footer'),
('printer_name', '', 'Default printer name'),
('receipt_width', '80mm', 'Receipt width for printing'),
('auto_print', 'true', 'Automatically print receipts after sale'),
('auto_open_drawer', 'false', 'Automatically open cash drawer after sale'),
('low_stock_threshold', '5', 'Low stock alert threshold'),
('backup_schedule', 'daily', 'Backup schedule (daily, weekly)'),
('dark_mode', 'false', 'Dark mode enabled'),
('offline_mode', 'false', 'Offline mode enabled')
ON CONFLICT (setting_key) DO NOTHING;

-- Insert default admin user (password: admin123 - CHANGE THIS IN PRODUCTION)
INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES
('Admin User', 'admin@littlehoney.com', '$2a$10$rOzJzJzJzJzJzJzJzJzJzOqJzJzJzJzJzJzJzJzJzJzJzJzJ', 'admin', true)
ON CONFLICT (email) DO NOTHING;

-- Insert default categories
INSERT INTO categories (name, description) VALUES
('Diapers', 'Baby diapers and nappies'),
('Formula', 'Baby formula and milk'),
('Clothing', 'Baby clothing and accessories'),
('Toys', 'Baby toys and entertainment'),
('Healthcare', 'Baby healthcare products'),
('Feeding', 'Bottles, nipples, and feeding accessories'),
('Bath & Skin', 'Bath and skincare products'),
('Furniture', 'Baby furniture and gear')
ON CONFLICT DO NOTHING;

-- Insert sample products
INSERT INTO products (sku, barcode, product_name, category_id, brand, cost_price, selling_price, stock_quantity, minimum_stock_level, is_active) VALUES
('DIAP001', '8901234567890', 'Premium Baby Diapers - Size M', (SELECT id FROM categories WHERE name = 'Diapers' LIMIT 1), 'Huggies', 45.00, 55.00, 100, 10, true),
('DIAP002', '8901234567891', 'Premium Baby Diapers - Size L', (SELECT id FROM categories WHERE name = 'Diapers' LIMIT 1), 'Huggies', 50.00, 60.00, 100, 10, true),
('FORM001', '8901234567892', 'Infant Formula - Stage 1', (SELECT id FROM categories WHERE name = 'Formula' LIMIT 1), 'Nestle', 250.00, 300.00, 50, 5, true),
('FORM002', '8901234567893', 'Infant Formula - Stage 2', (SELECT id FROM categories WHERE name = 'Formula' LIMIT 1), 'Nestle', 275.00, 325.00, 50, 5, true),
('CLOTH001', '8901234567894', 'Baby Onesie - White', (SELECT id FROM categories WHERE name = 'Clothing' LIMIT 1), ' Carter''s', 150.00, 200.00, 30, 5, true),
('TOY001', '8901234567895', 'Rattle Toy', (SELECT id FROM categories WHERE name = 'Toys' LIMIT 1), 'Fisher-Price', 75.00, 100.00, 40, 5, true),
('HEAL001', '8901234567896', 'Baby Shampoo', (SELECT id FROM categories WHERE name = 'Healthcare' LIMIT 1), 'Johnson''s', 125.00, 150.00, 60, 10, true),
('FEED001', '8901234567897', 'Feeding Bottle - 250ml', (SELECT id FROM categories WHERE name = 'Feeding' LIMIT 1), 'Philips Avent', 200.00, 250.00, 50, 10, true)
ON CONFLICT (sku) DO NOTHING;

-- Insert sample customers
INSERT INTO customers (name, phone, email, address, loyalty_points, credit_balance) VALUES
('John Smith', '9876543210', 'john@email.com', '123 Main St, City', 1250, 0),
('Sarah Johnson', '9876543211', 'sarah@email.com', '456 Oak Ave, Town', 890, 500),
('Mike Williams', '9876543212', 'mike@email.com', '789 Pine Rd, Village', 2100, 0),
('Emily Brown', '9876543213', 'emily@email.com', '321 Elm St, County', 450, 1200)
ON CONFLICT DO NOTHING;

-- Insert sample suppliers
INSERT INTO suppliers (name, phone, email, address, outstanding_balance) VALUES
('Baby Products Ltd', '9876543210', 'contact@babyproducts.com', '123 Industrial Area', 5000),
('Kids World', '9876543211', 'info@kidsworld.com', '456 Business Park', 0),
('Baby Care Co', '9876543212', 'sales@babycare.com', '789 Commercial Zone', 12000),
('Infant Supplies', '9876543213', 'orders@infantsupplies.com', '321 Trade Center', 3500)
ON CONFLICT DO NOTHING;
