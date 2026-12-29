const { query } = require('./db');

const DEFAULT_RULES = [
    { keyword: 'STARBUCKS', category: 'Food & Drink' },
    { keyword: 'UBER', category: 'Transport' },
    { keyword: 'LYFT', category: 'Transport' },
    { keyword: 'NETFLIX', category: 'Entertainment' },
    { keyword: 'SPOTIFY', category: 'Entertainment' },
    { keyword: 'AMAZON', category: 'Shopping' },
    { keyword: 'WALMART', category: 'Shopping' },
    { keyword: 'SHELL', category: 'Transport' },
    { keyword: 'TOTAL', category: 'Transport' },
];

const categorizeTransaction = async (userId, description) => {
    const descUpper = description.toUpperCase();

    // 1. Check User Custom Rules (Priority 1)
    const rulesRes = await query(
        'SELECT r.*, c.name as category_name FROM category_rules r JOIN categories c ON r.category_id = c.id WHERE r.user_id = $1 ORDER BY r.priority DESC',
        [userId]
    );
    for (const rule of rulesRes.rows) {
        if (rule.match_type === 'contains' && descUpper.includes(rule.pattern.toUpperCase())) return rule.category_name;
        if (rule.match_type === 'starts_with' && descUpper.startsWith(rule.pattern.toUpperCase())) return rule.category_name;
        if (rule.match_type === 'regex') {
            try {
                const re = new RegExp(rule.pattern, 'i');
                if (re.test(description)) return rule.category_name;
            } catch (e) { }
        }
    }

    // 2. Check User Learning Memory (Priority 2)
    const memoryRes = await query(
        'SELECT m.*, c.name as category_name FROM user_category_memory m JOIN categories c ON m.category_id = c.id WHERE m.user_id = $1 AND m.description_pattern = $2',
        [userId, description]
    );
    if (memoryRes.rows.length > 0) return memoryRes.rows[0].category_name;

    // 3. Check Default Rules (Priority 3)
    for (const rule of DEFAULT_RULES) {
        if (descUpper.includes(rule.keyword)) return rule.category;
    }

    return 'Uncategorized';
};

// Memory helper: Remember when a user manually changes a category
const rememberUserCategorization = async (userId, description, categoryId) => {
    await query(
        `INSERT INTO user_category_memory (user_id, description_pattern, category_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, description_pattern) DO UPDATE SET category_id = EXCLUDED.category_id`,
        [userId, description, categoryId]
    );
};

module.exports = { categorizeTransaction, rememberUserCategorization };
