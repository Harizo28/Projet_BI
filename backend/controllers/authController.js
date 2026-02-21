// backend/controllers/authController.js
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
};

// INSCRIPTION
exports.register = async (req, res) => {
    try {
        const { first_name, last_name, email, password, phone, address, city, zip_code } = req.body;

        // Vérifier si l'email existe
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Cet email est déjà utilisé.' });
        }

        // Hasher le mot de passe
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Créer l'utilisateur
        const [result] = await pool.query(
            'INSERT INTO users (first_name, last_name, email, password, phone, address, city, zip_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [first_name, last_name, email, hashedPassword, phone || null, address || null, city || null, zip_code || null]
        );

        const [newUser] = await pool.query('SELECT id, first_name, last_name, email, role FROM users WHERE id = ?', [result.insertId]);
        const token = generateToken(newUser[0]);

        res.status(201).json({
            message: 'Inscription réussie!',
            token,
            user: newUser[0]
        });
    } catch (error) {
        console.error('Erreur inscription:', error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// CONNEXION
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
        }

        const user = users[0];

        if (!user.is_active) {
            return res.status(403).json({ message: 'Compte désactivé. Contactez l\'admin.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
        }

        const token = generateToken(user);

        res.json({
            message: 'Connexion réussie!',
            token,
            user: {
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                address: user.address,
                city: user.city,
                zip_code: user.zip_code
            }
        });
    } catch (error) {
        console.error('Erreur connexion:', error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// PROFIL
exports.getProfile = async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, first_name, last_name, email, phone, address, city, zip_code, role, created_at FROM users WHERE id = ?',
            [req.user.id]
        );
        res.json(users[0]);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// MODIFIER PROFIL
exports.updateProfile = async (req, res) => {
    try {
        const { first_name, last_name, phone, address, city, zip_code } = req.body;

        await pool.query(
            'UPDATE users SET first_name = ?, last_name = ?, phone = ?, address = ?, city = ?, zip_code = ? WHERE id = ?',
            [first_name, last_name, phone, address, city, zip_code, req.user.id]
        );

        res.json({ message: 'Profil mis à jour avec succès.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};