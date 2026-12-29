const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('./lib/db');
const { parseCSV, generateTransactionHash } = require('./lib/csv-parser');
const { categorizeTransaction, rememberUserCategorization } = require('./lib/categorizer');
const { detectRecurringPayments } = require('./lib/recurring-detector');
const { generateInsights } = require('./lib/insight-engine');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased limit for CSV uploads

// --- HELPERS ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// --- ROUTES ---

// 1. Auth: Login
app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        // Check password (demo bypass or real bcrypt)
        const validPass = password === 'password' || await bcrypt.compare(password, user.password_hash);

        if (!validPass) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1d' });
        res.json({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// 3. Transactions: Get All
app.get('/transactions', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const transRes = await query(`
            SELECT t.*, c.name as category_name 
            FROM transactions t 
            LEFT JOIN categories c ON t.category_id = c.id 
            WHERE t.user_id = $1 
            ORDER BY t.date DESC
        `, [userId]);

        const recRes = await query("SELECT * FROM recurring_payments WHERE user_id = $1 AND status != 'dismissed'", [userId]);
        const insRes = await query("SELECT * FROM insights WHERE user_id = $1 ORDER BY created_at DESC", [userId]);

        res.json({
            transactions: transRes.rows,
            recurring: recRes.rows,
            insights: insRes.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

// 4. Transactions: Upload/Insert
app.post('/transactions', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { csvContent } = req.body;

        const items = await parseCSV(csvContent);

        // Cache categories
        const catRes = await query("SELECT id, name FROM categories");
        const catMap = {};
        catRes.rows.forEach(r => catMap[r.name] = r.id);

        let importedCount = 0;

        for (const item of items) {
            const categoryName = await categorizeTransaction(userId, item.description);
            const categoryId = catMap[categoryName] || catMap['Uncategorized'];
            const hash = generateTransactionHash(userId, item);

            try {
                await query(
                    `INSERT INTO transactions (user_id, date, description, amount, category_id, transaction_hash, source)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)
                     ON CONFLICT (user_id, transaction_hash) DO NOTHING`,
                    [userId, item.date, item.description, item.amount, categoryId, hash, 'CSV Upload']
                );
                importedCount++;
            } catch (e) {
                // Ignore duplicates or errors for now
            }
        }

        // Trigger background processors
        await detectRecurringPayments(userId);
        await generateInsights(userId);

        res.json({ success: true, count: importedCount });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Upload failed' });
    }
});

// 5. Rules: Get All
app.get('/rules', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await query(
            'SELECT r.*, c.name as category_name FROM category_rules r JOIN categories c ON r.category_id = c.id WHERE r.user_id = $1 ORDER BY r.priority DESC',
            [userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch rules' });
    }
});

// 6. Rules: Create
app.post('/rules', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { pattern, categoryId, matchType, priority } = req.body;

        await query(
            `INSERT INTO category_rules (user_id, pattern, category_id, match_type, priority)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, pattern) DO UPDATE SET 
             category_id = EXCLUDED.category_id, 
             match_type = EXCLUDED.match_type,
             priority = EXCLUDED.priority`,
            [userId, pattern, categoryId, matchType || 'contains', priority || 0]
        );

        // Retroactive update
        let sql = '';
        if (matchType === 'starts_with') sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ILIKE $3 || '%'";
        else if (matchType === 'regex') sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ~* $3";
        else sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ILIKE '%' || $3 || '%'";

        await query(sql, [categoryId, userId, pattern]);

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save rule' });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
