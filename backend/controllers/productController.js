// backend/controllers/productController.js
const pool = require('../config/db');

// Tous les produits (avec filtre, recherche, pagination)
exports.getAll = async (req, res) => {
    try {
        const { category, search, page = 1, limit = 12, sort = 'newest' } = req.query;

        let query = `
            SELECT p.*, c.name as category_name, COALESCE(s.quantity, 0) as stock_quantity
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN stock s ON p.id = s.product_id
            WHERE p.is_active = TRUE
        `;
        let countQuery = `SELECT COUNT(*) as total FROM products p WHERE p.is_active = TRUE`;
        let params = [];
        let countParams = [];

        if (category) {
            query += ' AND p.category_id = ?';
            countQuery += ' AND p.category_id = ?';
            params.push(category);
            countParams.push(category);
        }

        if (search) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            countQuery += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
            countParams.push(`%${search}%`, `%${search}%`);
        }

        // Tri
        switch (sort) {
            case 'price_asc': query += ' ORDER BY p.price ASC'; break;
            case 'price_desc': query += ' ORDER BY p.price DESC'; break;
            case 'name': query += ' ORDER BY p.name ASC'; break;
            default: query += ' ORDER BY p.created_at DESC';
        }

        // Pagination
        const offset = (page - 1) * limit;
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const [products] = await pool.query(query, params);
        const [total] = await pool.query(countQuery, countParams);

        res.json({
            products,
            pagination: {
                total: total[0].total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total[0].total / limit)
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Tous les produits (admin - inclut inactifs)
exports.getAllAdmin = async (req, res) => {
    try {
        const [products] = await pool.query(`
            SELECT p.*, c.name as category_name, COALESCE(s.quantity, 0) as stock_quantity
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN stock s ON p.id = s.product_id
            ORDER BY p.created_at DESC
        `);
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Un seul produit
exports.getOne = async (req, res) => {
    try {
        const [products] = await pool.query(`
            SELECT p.*, c.name as category_name, COALESCE(s.quantity, 0) as stock_quantity
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN stock s ON p.id = s.product_id
            WHERE p.id = ?
        `, [req.params.id]);

        if (products.length === 0) {
            return res.status(404).json({ message: 'Produit non trouvé.' });
        }

        res.json(products[0]);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Créer un produit
exports.create = async (req, res) => {
    try {
        const { name, description, price, compare_price, category_id, sku, quantity } = req.body;
        const image_url = req.file ? `/uploads/${req.file.filename}` : null;

        const [result] = await pool.query(
            'INSERT INTO products (name, description, price, compare_price, category_id, sku, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [name, description, price, compare_price || null, category_id || null, sku || null, image_url]
        );

        // Créer le stock initial
        await pool.query(
            'INSERT INTO stock (product_id, quantity) VALUES (?, ?)',
            [result.insertId, quantity || 0]
        );

        res.status(201).json({ message: 'Produit créé.', id: result.insertId });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Le SKU existe déjà.' });
        }
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Modifier un produit
exports.update = async (req, res) => {
    try {
        const { name, description, price, compare_price, category_id, sku, is_active } = req.body;
        const image_url = req.file ? `/uploads/${req.file.filename}` : undefined;

        let query = 'UPDATE products SET name=?, description=?, price=?, compare_price=?, category_id=?, sku=?, is_active=?';
        let params = [name, description, price, compare_price || null, category_id || null, sku || null, is_active !== undefined ? is_active : true];

        if (image_url) {
            query += ', image_url=?';
            params.push(image_url);
        }

        query += ' WHERE id=?';
        params.push(req.params.id);

        await pool.query(query, params);
        res.json({ message: 'Produit modifié.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Supprimer un produit
exports.delete = async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.json({ message: 'Produit supprimé.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};