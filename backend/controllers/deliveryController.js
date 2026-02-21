// backend/controllers/deliveryController.js
const pool = require('../config/db');

// Toutes les livraisons
exports.getAll = async (req, res) => {
    try {
        const [deliveries] = await pool.query(`
            SELECT d.*, o.status as order_status, o.shipping_address, o.shipping_city,
                   CONCAT(u.first_name, ' ', u.last_name) as customer_name, u.phone as customer_phone
            FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            JOIN users u ON o.user_id = u.id
            ORDER BY d.created_at DESC
        `);
        res.json(deliveries);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Mettre à jour la livraison
exports.update = async (req, res) => {
    try {
        const { status, tracking_number, carrier, notes } = req.body;

        let query = 'UPDATE deliveries SET status = ?';
        let params = [status];

        if (tracking_number) { query += ', tracking_number = ?'; params.push(tracking_number); }
        if (carrier) { query += ', carrier = ?'; params.push(carrier); }
        if (notes) { query += ', notes = ?'; params.push(notes); }
        if (status === 'delivered') { query += ', delivered_date = NOW()'; }

        query += ' WHERE id = ?';
        params.push(req.params.id);

        await pool.query(query, params);

        // Synchroniser le statut de la commande
        const [delivery] = await pool.query('SELECT order_id FROM deliveries WHERE id = ?', [req.params.id]);
        if (delivery.length > 0) {
            if (status === 'shipped' || status === 'in_transit') {
                await pool.query('UPDATE orders SET status = "shipped" WHERE id = ?', [delivery[0].order_id]);
            } else if (status === 'delivered') {
                await pool.query('UPDATE orders SET status = "delivered" WHERE id = ?', [delivery[0].order_id]);
                await pool.query('UPDATE payments SET status = "completed", paid_at = NOW() WHERE order_id = ? AND method = "cash_on_delivery"', [delivery[0].order_id]);
            }
        }

        res.json({ message: 'Livraison mise à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Tracking (public)
exports.track = async (req, res) => {
    try {
        const [delivery] = await pool.query(`
            SELECT d.*, o.status as order_status, o.shipping_city
            FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            WHERE d.tracking_number = ?
        `, [req.params.tracking]);

        if (delivery.length === 0) {
            return res.status(404).json({ message: 'Numéro de suivi non trouvé.' });
        }

        res.json(delivery[0]);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};