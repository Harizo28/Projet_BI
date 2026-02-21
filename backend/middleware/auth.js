// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Vérifier le token JWT
const authenticate = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ message: 'Accès refusé. Token manquant.' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [users] = await pool.query('SELECT id, first_name, last_name, email, role, is_active FROM users WHERE id = ?', [decoded.id]);

        if (users.length === 0) {
            return res.status(401).json({ message: 'Utilisateur non trouvé.' });
        }

        if (!users[0].is_active) {
            return res.status(403).json({ message: 'Compte désactivé.' });
        }

        req.user = users[0];
        next();
    } catch (error) {
        res.status(401).json({ message: 'Token invalide.' });
    }
};

// Vérifier le rôle
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Accès interdit. Rôle requis: ${roles.join(' ou ')}`
            });
        }
        next();
    };
};

module.exports = { authenticate, authorize };