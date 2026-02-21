-- =============================================
-- CRÉATION DE LA BASE DE DONNÉES
-- =============================================
CREATE DATABASE IF NOT EXISTS ecommerce_db;
USE ecommerce_db;

-- =============================================
-- TABLE: users (utilisateurs)
-- =============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    zip_code VARCHAR(10),
    role ENUM('client', 'manager', 'admin') DEFAULT 'client',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =============================================
-- TABLE: categories
-- =============================================
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- TABLE: products (produits)
-- =============================================
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    compare_price DECIMAL(10, 2),
    image_url VARCHAR(500),
    category_id INT,
    sku VARCHAR(100) UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- =============================================
-- TABLE: stock
-- =============================================
CREATE TABLE stock (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL UNIQUE,
    quantity INT NOT NULL DEFAULT 0,
    min_quantity INT DEFAULT 5,
    max_quantity INT DEFAULT 1000,
    last_restock_date TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- =============================================
-- TABLE: orders (commandes)
-- =============================================
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    shipping_address TEXT NOT NULL,
    shipping_city VARCHAR(100) NOT NULL,
    shipping_zip VARCHAR(10) NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =============================================
-- TABLE: order_items (articles dans chaque commande)
-- =============================================
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- =============================================
-- TABLE: payments (paiements)
-- =============================================
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL UNIQUE,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    method ENUM('cash_on_delivery', 'credit_card', 'bank_transfer') DEFAULT 'cash_on_delivery',
    status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    transaction_id VARCHAR(255),
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =============================================
-- TABLE: deliveries (livraisons)
-- =============================================
CREATE TABLE deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL UNIQUE,
    tracking_number VARCHAR(100),
    carrier VARCHAR(100) DEFAULT 'Standard',
    status ENUM('preparing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned') DEFAULT 'preparing',
    estimated_date DATE,
    delivered_date TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- =============================================
-- DONNÉES INITIALES : Catégories
-- =============================================
INSERT INTO categories (name, description) VALUES
('Electronique', 'Smartphones, laptops, accessoires electroniques'),
('Vetements', 'Mode homme et femme'),
('Maison', 'Decoration et equipement maison'),
('Sport', 'Equipements et vetements sportifs'),
('Livres', 'Livres, BD et magazines');

-- =============================================
-- DONNÉES INITIALES : Produits
-- =============================================
INSERT INTO products (name, description, price, compare_price, category_id, sku) VALUES
('iPhone 15 Pro', 'Apple iPhone 15 Pro 256GB', 12999.00, 13999.00, 1, 'IPHONE15PRO'),
('Samsung Galaxy S24', 'Samsung Galaxy S24 Ultra 512GB', 11499.00, 12999.00, 1, 'SAMSUNGS24'),
('MacBook Air M3', 'Apple MacBook Air 15 pouces M3', 15999.00, 17999.00, 1, 'MACBOOKAIRM3'),
('T-Shirt Nike', 'T-Shirt Nike Dri-FIT coton', 349.00, 449.00, 2, 'TSHIRTNIKE'),
('Jean Levis 501', 'Jean classique Levis 501 Original', 899.00, 1099.00, 2, 'LEVIS501'),
('Canape 3 Places', 'Canape moderne en tissu gris', 4999.00, 6999.00, 3, 'CANAPE3P'),
('Lampe LED Bureau', 'Lampe LED bureau reglable USB', 199.00, 299.00, 3, 'LAMPELED'),
('Ballon Football', 'Ballon Adidas officiel FIFA', 299.00, 399.00, 4, 'BALLONADIDAS'),
('Tapis Yoga', 'Tapis de yoga antiderapant 6mm', 249.00, 349.00, 4, 'TAPISYOGA'),
('Le Petit Prince', 'Antoine de Saint-Exupery - Edition collector', 89.00, 120.00, 5, 'PETITPRINCE');

-- =============================================
-- DONNÉES INITIALES : Stock
-- =============================================
INSERT INTO stock (product_id, quantity, min_quantity) VALUES
(1, 50, 5),
(2, 35, 5),
(3, 20, 3),
(4, 200, 20),
(5, 150, 15),
(6, 10, 2),
(7, 80, 10),
(8, 60, 10),
(9, 100, 10),
(10, 300, 30);