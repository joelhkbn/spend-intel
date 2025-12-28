'use client';

import React, { useState, useEffect } from 'react';
import { Container, Card, Button } from '@/components/UI';
import { Plus, Trash2, Shield, Settings, Info } from 'lucide-react';
import Link from 'next/link';

export default function RulesPage() {
    const [rules, setRules] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // New rule form state
    const [pattern, setPattern] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [matchType, setMatchType] = useState('contains');

    const fetchData = async () => {
        try {
            const [rulesRes, catsRes] = await Promise.all([
                fetch('/api/rules'),
                fetch('/api/transactions') // Just to get categories for now, but I should have a dedicated cat endpoint or get from elsewhere
            ]);
            const rulesData = await rulesRes.json();
            if (Array.isArray(rulesData)) {
                setRules(rulesData);
            } else {
                setRules([]);
            }

            // Seed categories from a known list or API
            setCategories([
                { id: 1, name: 'Food & Drink' },
                { id: 2, name: 'Transport' },
                { id: 3, name: 'Entertainment' },
                { id: 4, name: 'Shopping' },
                { id: 5, name: 'Utilities' },
                { id: 6, name: 'Health' },
                { id: 7, name: 'Income' },
                { id: 8, name: 'Uncategorized' }
            ]);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddRule = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pattern || !categoryId) return;

        try {
            const res = await fetch('/api/rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pattern, categoryId: parseInt(categoryId), matchType }),
            });
            if (res.ok) {
                setPattern('');
                setCategoryId('');
                fetchData();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteRule = async (ruleId: number) => {
        try {
            const res = await fetch('/api/rules', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ruleId }),
            });
            if (res.ok) fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div style={{ minHeight: '100vh', padding: '2rem 0' }}>
            <Container>
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <Link href="/" style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>← Back to Dashboard</Link>
                        </div>
                        <h1 style={{ fontSize: '2rem', fontWeight: '700' }}>Custom Rules</h1>
                        <p style={{ color: 'var(--secondary)' }}>Explicitly control how your transactions are categorized.</p>
                    </div>
                    <Settings size={32} color="var(--primary)" opacity={0.2} />
                </header>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
                    {/* Add Rule Form */}
                    <Card className="glass">
                        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Plus size={18} color="var(--primary)" /> Add New Rule
                        </h3>
                        <form onSubmit={handleAddRule}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--secondary)' }}>Description Contains (Pattern)</label>
                                <input
                                    type="text"
                                    value={pattern}
                                    onChange={(e) => setPattern(e.target.value)}
                                    placeholder="e.g. STARBUCKS"
                                    style={{
                                        width: '100%', padding: '0.75rem', borderRadius: '8px',
                                        background: 'var(--background)', color: 'var(--foreground)',
                                        border: '1px solid var(--card-border)', outline: 'none'
                                    }}
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--secondary)' }}>Match Type</label>
                                <select
                                    value={matchType}
                                    onChange={(e) => setMatchType(e.target.value)}
                                    style={{
                                        width: '100%', padding: '0.75rem', borderRadius: '8px',
                                        background: 'var(--background)', color: 'var(--foreground)',
                                        border: '1px solid var(--card-border)', outline: 'none'
                                    }}
                                >
                                    <option value="contains">Contains (Default)</option>
                                    <option value="starts_with">Starts With</option>
                                    <option value="regex">Regex (Advanced)</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--secondary)' }}>Assign to Category</label>
                                <select
                                    value={categoryId}
                                    onChange={(e) => setCategoryId(e.target.value)}
                                    style={{
                                        width: '100%', padding: '0.75rem', borderRadius: '8px',
                                        background: 'var(--background)', color: 'var(--foreground)',
                                        border: '1px solid var(--card-border)', outline: 'none'
                                    }}
                                >
                                    <option value="">Select Category...</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>

                            <Button style={{ width: '100%' }} variant="primary">Create Rule</Button>
                        </form>

                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0,112,243,0.05)', borderRadius: '8px', display: 'flex', gap: '0.75rem' }}>
                            <Info size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <p style={{ fontSize: '0.75rem', color: 'var(--secondary)', lineHeight: '1.4' }}>
                                Rules are applied in order of priority. When you create a rule, it will automatically update matching transactions in your history.
                            </p>
                        </div>
                    </Card>

                    {/* Rules List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Existing Rules</h3>
                        {(!Array.isArray(rules) || rules.length === 0) ? (
                            <Card className="glass" style={{ textAlign: 'center', padding: '3rem' }}>
                                <Shield size={40} color="var(--secondary)" opacity={0.3} style={{ marginBottom: '1rem' }} />
                                <p style={{ color: 'var(--secondary)' }}>No custom rules established yet.</p>
                            </Card>
                        ) : (
                            rules.map(rule => (
                                <Card key={rule.id} className="glass" style={{ padding: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                                <span style={{ fontWeight: '600' }}>{rule.pattern}</span>
                                                <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'var(--card-border)', color: 'var(--secondary)' }}>
                                                    {rule.match_type}
                                                </span>
                                            </div>
                                            <p style={{ fontSize: '0.8rem', color: 'var(--secondary)' }}>Maps to: <strong style={{ color: 'var(--foreground)' }}>{rule.category_name}</strong></p>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteRule(rule.id)}
                                            style={{ background: 'none', color: 'var(--error)', cursor: 'pointer', opacity: 0.6 }}
                                            title="Delete Rule"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </Card>
                            ))
                        )}
                    </div>
                </div>
            </Container>
        </div>
    );
}
