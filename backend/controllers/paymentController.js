// backend/controllers/paymentController.js
const pool = require('../config/db');

// Tous les paiements
exports.getAll = async (req, res) => {
    try {
        const [payments] = await pool.query(`
            SELECT p.*, o.status as order_status, CONCAT(u.first_name, ' ', u.last_name) as customer_name
            FROM payments p
            JOIN orders o ON p.order_id = o.id
            JOIN users u ON p.user_id = u.id
            ORDER BY p.created_at DESC
        `);
        res.json(payments);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Mettre à jour le statut du paiement
exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        let query = 'UPDATE payments SET status = ?';
        let params = [status];

        if (status === 'completed') {
            query += ', paid_at = NOW()';
        }

        query += ' WHERE id = ?';
        params.push(req.params.id);

        await pool.query(query, params);
        res.json({ message: 'Statut paiement mis à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};