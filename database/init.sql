SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

CREATE DATABASE IF NOT EXISTS rproduct_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rproduct_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('SuperAdmin', 'Admin', 'staff', 'customer') NOT NULL DEFAULT 'customer',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dining_tables (
    id INT AUTO_INCREMENT PRIMARY KEY,
    table_code VARCHAR(20) NOT NULL UNIQUE,
    table_name VARCHAR(50) NOT NULL,
    status ENUM('available', 'occupied', 'billing') DEFAULT 'available',
    active_session_code VARCHAR(30) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(25) NOT NULL UNIQUE,
    session_code VARCHAR(30) NULL,
    user_id INT NULL,
    table_code VARCHAR(20) NULL,
    order_source ENUM('qr_table', 'pos_walkin', 'online') DEFAULT 'qr_table',
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('unpaid', 'paid') DEFAULT 'unpaid',
    payment_method ENUM('cash', 'qr_promptpay', 'none') DEFAULT 'none',
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO dining_tables (table_code, table_name, status) VALUES 
('T01', 'โต๊ะ 1 (โซนแอร์)', 'available'),
('T02', 'โต๊ะ 2 (โซนแอร์)', 'available'),
('T03', 'โต๊ะ 3 (โซนสวน)', 'available'),
('T04', 'โต๊ะ 4 (โซนสวน)', 'available');

INSERT IGNORE INTO categories (id, name) VALUES (1, 'อาหารจานเดียว'), (2, 'กับข้าว'), (3, 'เครื่องดื่ม'), (4, 'ของหวาน');

INSERT IGNORE INTO products (id, category_id, name, description, price, image_url, is_available) VALUES
(1, 1, 'ข้าวผัดกะเพราหมูสับไข่ดาว', 'กะเพราแท้ผัดพริกแห้ง รสจัดจ้าน เสิร์ฟพร้อมไข่ดาวกรอบ', 65.00, 'https://images.unsplash.com/photo-1562565652-a0d8f0c59eb4?w=500', TRUE),
(2, 1, 'ข้าวผัดกุ้ง', 'ข้าวหอมมะลิผัดกุ้งสดตัวโต หอมกลิ่นกระทะ', 80.00, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=500', TRUE),
(3, 2, 'ต้มยำกุ้งน้ำข้น', 'กุ้งสดในน้ำต้มยำรสเข้มข้น หอมสมุนไพร', 180.00, 'https://images.unsplash.com/photo-1548943487-a2e4e43b4853?w=500', TRUE),
(4, 3, 'ชาไทยเย็น', 'ชาไทยสูตรเข้มข้น หวานมันกำลังดี', 45.00, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', TRUE),
(5, 4, 'ข้าวเหนียวมะม่วง', 'มะม่วงน้ำดอกไม้สุกหวาน เสิร์ฟพร้อมกะทิสด', 95.00, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500', TRUE);