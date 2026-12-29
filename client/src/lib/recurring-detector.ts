import { query } from './db';

interface Transaction {
    id: number;
    date: string;
    description: string;
    amount: number;
}

export const detectRecurringPayments = async (userId: number) => {
    // Get all transactions for user, sorted by date
    const res = await query(
        'SELECT id, date, description, amount FROM transactions WHERE user_id = $1 AND amount < 0 ORDER BY date DESC',
        [userId]
    );
    const transactions: Transaction[] = res.rows;

    // Group by normalized merchant/description
    const groups: Record<string, Transaction[]> = {};
    transactions.forEach(t => {
        const key = t.description.toUpperCase().replace(/\d+/g, '').trim(); // Basic normalization
        if (!groups[key]) groups[key] = [];
        groups[key].push(t);
    });

    const detected: any[] = [];

    for (const [key, items] of Object.entries(groups)) {
        if (items.length < 2) continue; // Need at least two to see a pattern

        // Check for monthly pattern (approx 28-32 days)
        let isRecurring = false;
        let totalAmount = 0;
        let lastDate = new Date(items[0].date);

        // Simple variance check: same amount (within 5%) and approx monthly
        const baseAmount = Math.abs(items[0].amount);
        let occurrences = 1;

        for (let i = 1; i < items.length; i++) {
            const prevDate = new Date(items[i].date);
            const diffDays = Math.floor((lastDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

            const amountDiff = Math.abs(Math.abs(items[i].amount) - baseAmount);
            const isSimilarAmount = amountDiff < (baseAmount * 0.1); // 10% variance allowed
            const isApproxMonthly = diffDays >= 26 && diffDays <= 34; // Recurring variance +/- 4 days

            if (isSimilarAmount && isApproxMonthly) {
                occurrences++;
                totalAmount += Math.abs(items[i].amount);
                lastDate = prevDate;
            }
        }

        if (occurrences >= 2) {
            const avgAmount = (totalAmount + baseAmount) / occurrences;
            const newestDate = new Date(items[0].date);
            const nextDate = new Date(newestDate);
            nextDate.setMonth(nextDate.getMonth() + 1);

            detected.push({
                merchant: items[0].description,
                avgAmount: parseFloat(avgAmount.toFixed(2)),
                frequency: 'monthly',
                lastChargeDate: newestDate.toISOString().split('T')[0],
                nextExpectedDate: nextDate.toISOString().split('T')[0]
            });
        }
    }

    // Update DB
    for (const item of detected) {
        await query(
            `INSERT INTO recurring_payments (user_id, merchant, avg_amount, frequency, last_charge_date, next_expected_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, merchant) DO UPDATE 
       SET avg_amount = EXCLUDED.avg_amount, 
           last_charge_date = EXCLUDED.last_charge_date,
           next_expected_date = EXCLUDED.next_expected_date
       WHERE recurring_payments.status != 'dismissed'`,
            [userId, item.merchant, item.avgAmount, item.frequency, item.lastChargeDate, item.nextExpectedDate]
        );
    }

    return detected;
};
