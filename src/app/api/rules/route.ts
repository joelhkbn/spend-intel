import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { query } from '@/lib/db';

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = (session.user as any).id;
    const res = await query(
        'SELECT r.*, c.name as category_name FROM category_rules r JOIN categories c ON r.category_id = c.id WHERE r.user_id = $1 ORDER BY r.priority DESC',
        [userId]
    );

    return NextResponse.json(res.rows);
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { pattern, categoryId, matchType, priority } = await req.json();
        const userId = (session.user as any).id;

        await query(
            `INSERT INTO category_rules (user_id, pattern, category_id, match_type, priority)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, pattern) DO UPDATE SET 
       category_id = EXCLUDED.category_id, 
       match_type = EXCLUDED.match_type,
       priority = EXCLUDED.priority`,
            [userId, pattern, categoryId, matchType || 'contains', priority || 0]
        );

        // Retroactive update for matching transactions
        let sql = '';
        if (matchType === 'starts_with') sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ILIKE $3 || '%'";
        else if (matchType === 'regex') sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ~* $3";
        else sql = "UPDATE transactions SET category_id = $1 WHERE user_id = $2 AND description ILIKE '%' || $3 || '%'";

        await query(sql, [categoryId, userId, pattern]);

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { ruleId } = await req.json();
        const userId = (session.user as any).id;
        await query('DELETE FROM category_rules WHERE id = $1 AND user_id = $2', [ruleId, userId]);
        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
