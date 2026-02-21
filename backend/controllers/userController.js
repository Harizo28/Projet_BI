// backend/controllers/userController.js
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// Tous les utilisateurs (admin)
exports.getAll = async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, first_name, last_name, email, phone, role, is_active, created_at FROM users ORDER BY created_at DESC'
        );
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Modifier le rôle
exports.updateRole = async (req, res) => {
    try {
        const { role } = req.body;
        await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
        res.json({ message: 'Rôle mis à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Activer/Désactiver
exports.toggleActive = async (req, res) => {
    try {
        await pool.query('UPDATE users SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
        res.json({ message: 'Statut mis à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Supprimer
exports.delete = async (req, res) => {
    try {
        if (req.params.id == req.user.id) {
            return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte.' });
        }
        await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ message: 'Utilisateur supprimé.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Dashboard stats
exports.getDashboard = async (req, res) => {
    try {
        const [totalUsers] = await pool.query('SELECT COUNT(*) as count FROM users');
        const [totalProducts] = await pool.query('SELECT COUNT(*) as count FROM products WHERE is_active = TRUE');
        const [totalOrders] = await pool.query('SELECT COUNT(*) as count FROM orders');
        const [totalRevenue] = await pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE status != "cancelled"');
        const [pendingOrders] = await pool.query('SELECT COUNT(*) as count FROM orders WHERE status = "pending"');
        const [lowStock] = await pool.query('SELECT COUNT(*) as count FROM stock WHERE quantity <= min_quantity');

        const [recentOrders] = await pool.query(`
            SELECT o.id, o.total_amount, o.status, o.created_at,
                   CONCAT(u.first_name, ' ', u.last_name) as customer_name
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
            LIMIT 5
        `);

        const [monthlySales] = await pool.query(`
            SELECT DATE_FORMAT(created_at, '%Y-%m') as month, 
                   COUNT(*) as orders, 
                   SUM(total_amount) as revenue
            FROM orders WHERE status != 'cancelled'
            GROUP BY month
            ORDER BY month DESC
            LIMIT 6
        `);

        res.json({
            stats: {
                totalUsers: totalUsers[0].count,
                totalProducts: totalProducts[0].count,
                totalOrders: totalOrders[0].count,
                totalRevenue: totalRevenue[0].total,
                pendingOrders: pendingOrders[0].count,
                lowStock: lowStock[0].count
            },
            recentOrders,
            monthlySales
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Stock management
exports.getStock = async (req, res) => {
    try {
        const [stock] = await pool.query(`
            SELECT s.*, p.name as product_name, p.sku, p.price, c.name as category_name
            FROM stock s
            JOIN products p ON s.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY s.quantity ASC
        `);
        res.json(stock);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.updateStock = async (req, res) => {
    try {
        const { quantity, min_quantity } = req.body;
        await pool.query(
            'UPDATE stock SET quantity = ?, min_quantity = ?, last_restock_date = NOW() WHERE product_id = ?',
            [quantity, min_quantity || 5, req.params.productId]
        );
        res.json({ message: 'Stock mis à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};