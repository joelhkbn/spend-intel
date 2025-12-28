'use client';

import React from 'react';
import { Card } from './UI';
import { Lightbulb, TrendingUp, TrendingDown, DollarSign, Wallet } from 'lucide-react';

interface Insight {
    id: number;
    type: string;
    title: string;
    description: string;
    value_data: any;
}

export const InsightsPanel = ({ insights }: { insights: Insight[] }) => {
    if (insights.length === 0) return null;

    const getIcon = (type: string) => {
        switch (type) {
            case 'spending_trend': return <TrendingUp size={18} color="var(--primary)" />;
            case 'top_category': return <Wallet size={18} color="var(--accent)" />;
            case 'subscriptions': return <DollarSign size={18} color="var(--success)" />;
            default: return <Lightbulb size={18} color="var(--primary)" />;
        }
    };

    return (
        <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Lightbulb size={20} color="var(--primary)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: '600' }}>Smart Insights</h3>
            </div>
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1rem'
            }}>
                {insights.map(insight => (
                    <Card key={insight.id} className="glass" style={{ borderLeft: '4px solid var(--primary)', padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <div style={{
                                width: '32px', height: '32px', borderRadius: '8px',
                                background: 'var(--glass-bg)', display: 'flex',
                                alignItems: 'center', justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                {getIcon(insight.type)}
                            </div>
                            <div>
                                <h4 style={{ fontSize: '0.95rem', marginBottom: '0.25rem' }}>{insight.title}</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--secondary)', lineHeight: '1.4' }}>{insight.description}</p>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
};
