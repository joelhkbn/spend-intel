const crypto = require('crypto');
const Papa = require('papaparse');

function generateTransactionHash(userId, transaction) {
    const data = `${userId}-${transaction.date}-${transaction.description}-${transaction.amount}`;
    return crypto.createHash('md5').update(data).digest('hex');
}

function parseCSV(content) {
    return new Promise((resolve, reject) => {
        Papa.parse(content, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const transactions = results.data.map(row => {
                    // Normalization
                    const amount = parseFloat(row.Amount || row.amount || '0');
                    // Simple heuristic: if no date, use today
                    let date = row.Date || row.date || new Date().toISOString().split('T')[0];

                    return {
                        date,
                        description: row.Description || row.description || 'Unknown',
                        amount,
                        category: row.Category || row.category || 'Uncategorized'
                    };
                });
                resolve(transactions);
            },
            error: (err) => reject(err)
        });
    });
}

module.exports = { generateTransactionHash, parseCSV };
