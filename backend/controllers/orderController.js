// backend/controllers/orderController.js
const pool = require('../config/db');

// Créer une commande
exports.create = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const { items, shipping_address, shipping_city, shipping_zip, shipping_phone, notes, payment_method } = req.body;

        // Calculer le total et vérifier le stock
        let total = 0;
        for (const item of items) {
            const [product] = await connection.query('SELECT price FROM products WHERE id = ? AND is_active = TRUE', [item.product_id]);
            if (product.length === 0) {
                await connection.rollback();
                return res.status(400).json({ message: `Produit ID ${item.product_id} non trouvé.` });
            }

            const [stock] = await connection.query('SELECT quantity FROM stock WHERE product_id = ?', [item.product_id]);
            if (stock.length === 0 || stock[0].quantity < item.quantity) {
                await connection.rollback();
                return res.status(400).json({ message: `Stock insuffisant pour le produit ID ${item.product_id}.` });
            }

            total += product[0].price * item.quantity;
        }

        // Créer la commande
        const [orderResult] = await connection.query(
            'INSERT INTO orders (user_id, total_amount, shipping_address, shipping_city, shipping_zip, shipping_phone, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, total, shipping_address, shipping_city, shipping_zip, shipping_phone, notes || null]
        );

        const orderId = orderResult.insertId;

        // Ajouter les items et réduire le stock
        for (const item of items) {
            const [product] = await connection.query('SELECT name, price FROM products WHERE id = ?', [item.product_id]);
            const unitPrice = product[0].price;

            await connection.query(
                'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)',
                [orderId, item.product_id, product[0].name, item.quantity, unitPrice, unitPrice * item.quantity]
            );

            await connection.query(
                'UPDATE stock SET quantity = quantity - ? WHERE product_id = ?',
                [item.quantity, item.product_id]
            );
        }

        // Créer le paiement
        await connection.query(
            'INSERT INTO payments (order_id, user_id, amount, method) VALUES (?, ?, ?, ?)',
            [orderId, req.user.id, total, payment_method || 'cash_on_delivery']
        );

        // Créer la livraison
        const estimatedDate = new Date();
        estimatedDate.setDate(estimatedDate.getDate() + 5);

        await connection.query(
            'INSERT INTO deliveries (order_id, tracking_number, estimated_date) VALUES (?, ?, ?)',
            [orderId, 'TRK' + Date.now(), estimatedDate]
        );

        await connection.commit();

        res.status(201).json({
            message: 'Commande créée avec succès!',
            order_id: orderId,
            total_amount: total
        });
    } catch (error) {
        await connection.rollback();
        console.error('Erreur commande:', error);
        res.status(500).json({ message: 'Erreur serveur.' });
    } finally {
        connection.release();
    }
};

// Mes commandes (client)
exports.getMyOrders = async (req, res) => {
    try {
        const [orders] = await pool.query(`
            SELECT o.*, p.method as payment_method, p.status as payment_status,
                   d.status as delivery_status, d.tracking_number
            FROM orders o
            LEFT JOIN payments p ON o.id = p.order_id
            LEFT JOIN deliveries d ON o.id = d.order_id
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC
        `, [req.user.id]);

        // Récupérer les items pour chaque commande
        for (let order of orders) {
            const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            order.items = items;
        }

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Toutes les commandes (admin)
exports.getAll = async (req, res) => {
    try {
        const [orders] = await pool.query(`
            SELECT o.*, CONCAT(u.first_name, ' ', u.last_name) as customer_name, u.email as customer_email,
                   p.method as payment_method, p.status as payment_status,
                   d.status as delivery_status, d.tracking_number
            FROM orders o
            JOIN users u ON o.user_id = u.id
            LEFT JOIN payments p ON o.id = p.order_id
            LEFT JOIN deliveries d ON o.id = d.order_id
            ORDER BY o.created_at DESC
        `);

        for (let order of orders) {
            const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            order.items = items;
        }

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Détail d'une commande
exports.getOne = async (req, res) => {
    try {
        const [orders] = await pool.query(`
            SELECT o.*, CONCAT(u.first_name, ' ', u.last_name) as customer_name, u.email as customer_email,
                   p.method as payment_method, p.status as payment_status, p.amount as payment_amount,
                   d.status as delivery_status, d.tracking_number, d.carrier, d.estimated_date
            FROM orders o
            JOIN users u ON o.user_id = u.id
            LEFT JOIN payments p ON o.id = p.order_id
            LEFT JOIN deliveries d ON o.id = d.order_id
            WHERE o.id = ?
        `, [req.params.id]);

        if (orders.length === 0) {
            return res.status(404).json({ message: 'Commande non trouvée.' });
        }

        const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
        orders[0].items = items;

        res.json(orders[0]);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Modifier le statut d'une commande
exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;

        await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);

        // Mettre à jour automatiquement la livraison
        if (status === 'shipped') {
            await pool.query('UPDATE deliveries SET status = "shipped" WHERE order_id = ?', [req.params.id]);
        } else if (status === 'delivered') {
            await pool.query('UPDATE deliveries SET status = "delivered", delivered_date = NOW() WHERE order_id = ?', [req.params.id]);
            await pool.query('UPDATE payments SET status = "completed", paid_at = NOW() WHERE order_id = ?', [req.params.id]);
        } else if (status === 'cancelled') {
            // Restaurer le stock
            const [items] = await pool.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [req.params.id]);
            for (const item of items) {
                await pool.query('UPDATE stock SET quantity = quantity + ? WHERE product_id = ?', [item.quantity, item.product_id]);
            }
            await pool.query('UPDATE payments SET status = "refunded" WHERE order_id = ?', [req.params.id]);
            await pool.query('UPDATE deliveries SET status = "returned" WHERE order_id = ?', [req.params.id]);
        }

        res.json({ message: 'Statut mis à jour.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};