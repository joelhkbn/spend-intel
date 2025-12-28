'use client';

import React, { useState } from 'react';
import { Card } from './UI';
import { Search, Download, Edit2, Check, X } from 'lucide-react';

interface Transaction {
    id: number;
    date: string;
    description: string;
    amount: number;
    category_name: string;
    category_id?: number;
}

interface Category {
    id: number;
    name: string;
}

export const TransactionTable = ({
    transactions,
    categories,
    onCategoryUpdate
}: {
    transactions: Transaction[],
    categories: Category[],
    onCategoryUpdate: () => void
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [selectedCat, setSelectedCat] = useState<number>(0);
    const [mounted, setMounted] = useState(false);

    React.useEffect(() => {
        setMounted(true);
    }, []);

    const filtered = transactions.filter(t =>
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.category_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleExport = () => {
        const headers = ['Date', 'Description', 'Amount', 'Category'];
        const csvData = filtered.map(t => [t.date, t.description, t.amount, t.category_name]);
        const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'transactions_export.csv';
        a.click();
    };

    const startEdit = (t: Transaction) => {
        setEditingId(t.id);
        setSelectedCat(t.category_id || 0);
    };

    const saveEdit = async (transactionId: number) => {
        try {
            const res = await fetch('/api/transactions', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ transactionId, categoryId: selectedCat }),
            });
            if (res.ok) {
                onCategoryUpdate();
                setEditingId(null);
            }
        } catch (err) {
            console.error('Failed to update category:', err);
        }
    };

    return (
        <Card className="glass" style={{ marginTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h3>History</h3>
                    <span style={{ fontSize: '0.75rem', color: 'var(--secondary)' }}>{filtered.length} transactions</span>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--secondary)' }} />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                padding: '0.6rem 1rem 0.6rem 2.5rem',
                                borderRadius: '8px',
                                border: '1px solid var(--card-border)',
                                background: 'var(--glass-bg)',
                                color: 'var(--foreground)',
                                outline: 'none',
                                width: '240px'
                            }}
                        />
                    </div>
                    <button onClick={handleExport} className="glass" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', borderRadius: '8px' }}>
                        <Download size={18} /> Export
                    </button>
                </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--secondary)', fontSize: '0.85rem' }}>
                            <th style={{ padding: '1rem 0.5rem' }}>Date</th>
                            <th style={{ padding: '1rem 0.5rem' }}>Description</th>
                            <th style={{ padding: '1rem 0.5rem' }}>Amount</th>
                            <th style={{ padding: '1rem 0.5rem' }}>Category</th>
                            <th style={{ padding: '1rem 0.5rem' }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(t => (
                            <tr key={t.id} style={{ borderBottom: '1px solid var(--card-border)', fontSize: '0.9rem' }}>
                                <td style={{ padding: '1rem 0.5rem' }}>{mounted ? new Date(t.date).toLocaleDateString() : ''}</td>
                                <td style={{ padding: '1rem 0.5rem' }}>{t.description}</td>
                                <td style={{ padding: '1rem 0.5rem', color: t.amount < 0 ? 'var(--error)' : 'var(--success)', fontWeight: '600' }}>
                                    {t.amount < 0 ? '-' : ''}${Math.abs(t.amount).toLocaleString()}
                                </td>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                    {editingId === t.id ? (
                                        <select
                                            value={selectedCat}
                                            onChange={(e) => setSelectedCat(parseInt(e.target.value))}
                                            style={{
                                                padding: '0.2rem 0.4rem',
                                                borderRadius: '4px',
                                                background: 'var(--glass-bg)',
                                                color: 'var(--foreground)',
                                                border: '1px solid var(--primary)'
                                            }}
                                        >
                                            {categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    ) : (
                                        <span style={{
                                            padding: '0.2rem 0.6rem',
                                            borderRadius: '20px',
                                            fontSize: '0.75rem',
                                            background: 'var(--card-border)'
                                        }}>
                                            {t.category_name}
                                        </span>
                                    )}
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                                    {editingId === t.id ? (
                                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                            <button onClick={() => saveEdit(t.id)} style={{ background: 'none', color: 'var(--success)', cursor: 'pointer' }}>
                                                <Check size={16} />
                                            </button>
                                            <button onClick={() => setEditingId(null)} style={{ background: 'none', color: 'var(--error)', cursor: 'pointer' }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <button onClick={() => startEdit(t)} style={{ background: 'none', color: 'var(--secondary)', cursor: 'pointer' }}>
                                            <Edit2 size={14} />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};
