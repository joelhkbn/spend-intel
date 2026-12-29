const { query } = require('./db');

const generateInsights = async (userId) => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // 1. Spending vs previous month
    const spendRes = await query(
        `SELECT 
      SUM(CASE WHEN EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3 THEN ABS(amount) ELSE 0 END) as current_spend,
      SUM(CASE WHEN EXTRACT(MONTH FROM date) = $4 AND EXTRACT(YEAR FROM date) = $5 THEN ABS(amount) ELSE 0 END) as prev_spend
     FROM transactions 
     WHERE user_id = $1 AND amount < 0`,
        [userId, currentMonth, currentYear, prevMonth, prevYear]
    );

    const { current_spend, prev_spend } = spendRes.rows[0];
    const insights = [];

    if (prev_spend > 0) {
        const diff = ((current_spend - prev_spend) / prev_spend) * 100;
        const direction = diff > 0 ? 'more' : 'less';
        // Only show if > 5% change
        if (Math.abs(diff) > 5) {
            insights.push({
                type: 'spending_trend',
                title: `Spending ${direction}`,
                description: `You spent ${Math.abs(Math.round(diff))}% ${direction} than last month.`,
                value_data: { diff, current_spend, prev_spend }
            });
        }
    }

    // 2. Top spending category
    const catRes = await query(
        `SELECT c.name, SUM(ABS(t.amount)) as total
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     WHERE t.user_id = $1 AND t.amount < 0 AND EXTRACT(MONTH FROM t.date) = $2 AND EXTRACT(YEAR FROM t.date) = $3
     GROUP BY c.name
     ORDER BY total DESC LIMIT 1`,
        [userId, currentMonth, currentYear]
    );
    if (catRes.rows.length > 0) {
        insights.push({
            type: 'top_category',
            title: 'Top Category',
            description: `Your biggest expense this month is ${catRes.rows[0].name}.`,
            value_data: { category: catRes.rows[0].name, amount: catRes.rows[0].total }
        });
    }

    // 3. Subscription total
    const subRes = await query(
        `SELECT SUM(avg_amount) as total FROM recurring_payments 
     WHERE user_id = $1 AND status != 'dismissed'`,
        [userId]
    );
    if (subRes.rows[0].total > 0) {
        insights.push({
            type: 'subscriptions',
            title: 'Monthly Subscriptions',
            description: `Your recurring subscriptions cost you $${subRes.rows[0].total} per month.`,
            value_data: { total: subRes.rows[0].total }
        });
    }

    // 4. Largest transaction
    const largeRes = await query(
        `SELECT description, ABS(amount) as amount FROM transactions
     WHERE user_id = $1 AND amount < 0 AND EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3
     ORDER BY ABS(amount) DESC LIMIT 1`,
        [userId, currentMonth, currentYear]
    );
    if (largeRes.rows.length > 0) {
        insights.push({
            type: 'largest_transaction',
            title: 'Largest Purchase',
            description: `Largest transaction: $${largeRes.rows[0].amount} at ${largeRes.rows[0].description}.`,
            value_data: { amount: largeRes.rows[0].amount, merchant: largeRes.rows[0].description }
        });
    }

    // Clear old insights and save new ones
    await query('DELETE FROM insights WHERE user_id = $1', [userId]);
    for (const ins of insights) {
        await query(
            'INSERT INTO insights (user_id, type, title, description, value_data) VALUES ($1, $2, $3, $4, $5)',
            [userId, ins.type, ins.title, ins.description, JSON.stringify(ins.value_data)]
        );
    }

    return insights;
};

module.exports = { generateInsights };
