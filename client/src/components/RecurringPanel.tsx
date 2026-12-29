'use client';

import React from 'react';
import { Card, Button } from './UI';
import { Calendar, Check, X, RefreshCw } from 'lucide-react';

interface RecurringPayment {
    id: number;
    merchant: string;
    avg_amount: number;
    frequency: string;
    last_charge_date: string;
    next_expected_date: string;
    status: string;
}

export const RecurringPanel = ({ recurring }: { recurring: RecurringPayment[] }) => {
    if (recurring.length === 0) return null;

    return (
        <Card className="glass" style={{ height: '400px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <RefreshCw size={20} color="var(--primary)" />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Recurring Payments</h3>
                </div>
                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'var(--primary-glow)', borderRadius: '20px', color: 'var(--primary)' }}>
                    {recurring.length} Found
                </span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem' }}>
                {recurring.map(item => (
                    <div key={item.id} style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        background: 'var(--glass-bg)',
                        marginBottom: '0.75rem',
                        border: '1px solid var(--card-border)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>{item.merchant}</span>
                            <span style={{ fontWeight: '700', color: 'var(--error)' }}>${item.avg_amount}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--secondary)', fontSize: '0.75rem' }}>
                                <Calendar size={12} />
                                Next: {new Date(item.next_expected_date).toLocaleDateString()}
                            </div>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button style={{ padding: '0.25rem', borderRadius: '4px', background: 'rgba(0, 200, 83, 0.1)', color: 'var(--success)', border: 'none', cursor: 'pointer' }}>
                                    <Check size={14} />
                                </button>
                                <button style={{ padding: '0.25rem', borderRadius: '4px', background: 'rgba(255, 82, 82, 0.1)', color: 'var(--error)', border: 'none', cursor: 'pointer' }}>
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
};
