// backend/controllers/categoryController.js
const pool = require('../config/db');

// Toutes les catégories
exports.getAll = async (req, res) => {
    try {
        const [categories] = await pool.query(
            `SELECT c.*, COUNT(p.id) as product_count
             FROM categories c
             LEFT JOIN products p ON c.id = p.category_id AND p.is_active = TRUE
             GROUP BY c.id
             ORDER BY c.name`
        );
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Catégories actives (pour le frontend)
exports.getActive = async (req, res) => {
    try {
        const [categories] = await pool.query(
            `SELECT c.*, COUNT(p.id) as product_count
             FROM categories c
             LEFT JOIN products p ON c.id = p.category_id AND p.is_active = TRUE
             WHERE c.is_active = TRUE
             GROUP BY c.id
             ORDER BY c.name`
        );
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Créer une catégorie
exports.create = async (req, res) => {
    try {
        const { name, description } = req.body;
        const image_url = req.file ? `/uploads/${req.file.filename}` : null;

        const [existing] = await pool.query('SELECT id FROM categories WHERE name = ?', [name]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Cette catégorie existe déjà.' });
        }

        const [result] = await pool.query(
            'INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)',
            [name, description || null, image_url]
        );

        res.status(201).json({ message: 'Catégorie créée.', id: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Modifier une catégorie
exports.update = async (req, res) => {
    try {
        const { name, description, is_active } = req.body;
        const image_url = req.file ? `/uploads/${req.file.filename}` : undefined;

        let query = 'UPDATE categories SET name = ?, description = ?, is_active = ?';
        let params = [name, description, is_active];

        if (image_url) {
            query += ', image_url = ?';
            params.push(image_url);
        }

        query += ' WHERE id = ?';
        params.push(req.params.id);

        await pool.query(query, params);
        res.json({ message: 'Catégorie modifiée.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// Supprimer une catégorie
exports.delete = async (req, res) => {
    try {
        await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
        res.json({ message: 'Catégorie supprimée.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};