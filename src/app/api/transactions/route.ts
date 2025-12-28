import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { query } from '@/lib/db';
import { parseCSV, generateTransactionHash } from '@/lib/csv-parser';
import { categorizeTransaction } from '@/lib/categorizer';
import { detectRecurringPayments } from '@/lib/recurring-detector';
import { generateInsights } from '@/lib/insight-engine';

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = (session.user as any).id;

    // Get Transactions
    const res = await query(
        `SELECT t.*, c.name as category_name 
     FROM transactions t 
     LEFT JOIN categories c ON t.category_id = c.id 
     WHERE t.user_id = $1 
     ORDER BY t.date DESC`,
        [userId]
    );

    // Get Recurring Payments
    const recurring = await query(
        'SELECT * FROM recurring_payments WHERE user_id = $1 AND status != \'dismissed\'',
        [userId]
    );

    // Get Insights
    const insights = await query(
        'SELECT * FROM insights WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
    );

    return NextResponse.json({
        transactions: res.rows,
        recurring: recurring.rows,
        insights: insights.rows
    });
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { csvContent } = await req.json();
        const userId = (session.user as any).id;
        const items = await parseCSV(csvContent);

        const catRes = await query("SELECT id, name FROM categories");
        const catMap: Record<string, number> = {};
        catRes.rows.forEach(r => catMap[r.name] = r.id);

        const results = [];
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
                results.push({ ...item, status: 'imported' });
            } catch (e) {
                results.push({ ...item, status: 'error' });
            }
        }

        // Trigger v0.2 Background Services
        await detectRecurringPayments(userId);
        await generateInsights(userId);

        return NextResponse.json({ success: true, count: results.length });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { transactionId, categoryId } = await req.json();
        const userId = (session.user as any).id;

        // Update Transaction
        await query(
            'UPDATE transactions SET category_id = $1 WHERE id = $2 AND user_id = $3',
            [categoryId, transactionId, userId]
        );

        // Learning Memory: Remember this change for future auto-categorization
        const transRes = await query('SELECT description FROM transactions WHERE id = $1', [transactionId]);
        if (transRes.rows.length > 0) {
            const { categorizeTransaction, rememberUserCategorization } = require('@/lib/categorizer');
            await rememberUserCategorization(userId, transRes.rows[0].description, categoryId);
        }

        // Refresh insights as categories changed
        await generateInsights(userId);

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
