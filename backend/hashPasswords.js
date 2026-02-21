// backend/createUsers.js
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function createUsers() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        // Supprimer les anciens users
        await connection.query('DELETE FROM users');
        console.log('');
        console.log('🗑️  Anciens utilisateurs supprimes');

        // Hasher les mots de passe
        const adminHash = await bcrypt.hash('admin123', 10);
        const managerHash = await bcrypt.hash('manager123', 10);

        // Insérer Admin
        await connection.query(
            'INSERT INTO users (first_name, last_name, email, password, role) VALUES (?, ?, ?, ?, ?)',
            ['Admin', 'System', 'admin@ecommerce.com', adminHash, 'admin']
        );
        console.log('✅ Admin cree : admin@ecommerce.com / admin123');

        // Insérer Manager
        await connection.query(
            'INSERT INTO users (first_name, last_name, email, password, role) VALUES (?, ?, ?, ?, ?)',
            ['Manager', 'Stock', 'manager@ecommerce.com', managerHash, 'manager']
        );
        console.log('✅ Manager cree : manager@ecommerce.com / manager123');

        // Vérifier
        const [users] = await connection.query('SELECT id, first_name, email, role FROM users');
        console.log('');
        console.log('📋 Utilisateurs dans la base :');
        console.table(users);

        // Test de vérification du mot de passe
        const [admin] = await connection.query('SELECT password FROM users WHERE email = ?', ['admin@ecommerce.com']);
        const isMatch = await bcrypt.compare('admin123', admin[0].password);
        console.log('');
        console.log('🔐 Test mot de passe admin123 :', isMatch ? '✅ CORRECT' : '❌ INCORRECT');
        console.log('');

    } catch (error) {
        console.error('❌ Erreur:', error.message);
    }

    await connection.end();
}

createUsers();