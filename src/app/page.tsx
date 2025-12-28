'use client';

import React, { useEffect, useState } from 'react';
import { Container, Button } from '@/components/UI';
import { CSVUpload } from '@/components/CSVUpload';
import { VisionAnalyzer } from '@/components/VisionAnalyzer';
import { DashboardSummary } from '@/components/DashboardSummary';
import { CategoryBreakdown } from '@/components/CategoryBreakdown';
import { TransactionTable } from '@/components/TransactionTable';
import { InsightsPanel } from '@/components/InsightsPanel';
import { RecurringPanel } from '@/components/RecurringPanel';
import { FileText, Sparkles, Settings, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function App() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [recurring, setRecurring] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ingestMode, setIngestMode] = useState<'csv' | 'ai'>('csv');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/transactions');
      const data = await res.json();
      if (data.transactions) {
        setTransactions(data.transactions);
        setRecurring(data.recurring || []);
        setInsights(data.insights || []);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVisionComplete = async (analyzedData: any[]) => {
    try {
      const res = await fetch('/api/transactions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: analyzedData }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Failed to save vision results:', err);
    }
  };

  // Calculate metrics
  const totalSpent = Math.abs(transactions.reduce((acc, t) => t.amount < 0 ? acc + t.amount : acc, 0));

  const categoriesMap: Record<string, number> = {};
  transactions.forEach(t => {
    if (t.amount < 0) {
      const amt = Math.abs(t.amount);
      categoriesMap[t.category_name] = (categoriesMap[t.category_name] || 0) + amt;
    }
  });

  const categoryData = Object.entries(categoriesMap).map(([category, amount]) => ({ category, amount }));
  const topCategory = categoryData.sort((a, b) => b.amount - a.amount)[0]?.category || 'None';

  const uncategorizedCount = transactions.filter(t => t.category_name === 'Uncategorized').length;

  // Mock categories for the table - should ideally fetch from a real categories API
  const categories = [
    { id: 1, name: 'Food & Drink' },
    { id: 2, name: 'Transport' },
    { id: 3, name: 'Entertainment' },
    { id: 4, name: 'Shopping' },
    { id: 5, name: 'Utilities' },
    { id: 6, name: 'Health' },
    { id: 7, name: 'Income' },
    { id: 8, name: 'Uncategorized' }
  ];

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 0' }}>
      <Container>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '700', letterSpacing: '-0.05em' }}>Spend <span style={{ color: 'var(--primary)' }}>Intel</span></h1>
            <p style={{ color: 'var(--secondary)' }}>v0.2 — Intelligent Wealth Assistant.</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <Link href="/rules">
              <Button variant="ghost" className="glass" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={18} /> Rules
              </Button>
            </Link>
            <div style={{ display: 'flex', gap: '0.4rem', background: 'var(--card-bg)', padding: '0.4rem', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
              <button
                onClick={() => setIngestMode('csv')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  background: ingestMode === 'csv' ? 'var(--primary)' : 'transparent',
                  color: ingestMode === 'csv' ? 'white' : 'var(--secondary)',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  fontSize: '0.85rem', border: 'none', cursor: 'pointer'
                }}
              >
                <FileText size={16} /> CSV
              </button>
              <button
                onClick={() => setIngestMode('ai')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  background: ingestMode === 'ai' ? 'linear-gradient(90deg, var(--primary), var(--accent))' : 'transparent',
                  color: ingestMode === 'ai' ? 'white' : 'var(--secondary)',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  fontSize: '0.85rem', border: 'none', cursor: 'pointer'
                }}
              >
                <Sparkles size={16} /> AI Vision
              </button>
            </div>
          </div>
        </header>

        {uncategorizedCount > 0 && (
          <div style={{
            background: 'rgba(255, 145, 0, 0.1)',
            border: '1px solid rgba(255, 145, 0, 0.2)',
            padding: '0.75rem 1.5rem',
            borderRadius: '12px',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#e67e22', fontWeight: '500' }}>
              <AlertTriangle size={20} />
              {uncategorizedCount} transactions need categorization
            </div>
            <Link href="/rules" style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: '600' }}>Define Rules →</Link>
          </div>
        )}

        {transactions.length === 0 && !loading ? (
          <div style={{ maxWidth: '500px', margin: '4rem auto' }}>
            {ingestMode === 'csv' ? (
              <CSVUpload onUploadSuccess={fetchData} />
            ) : (
              <VisionAnalyzer onAnalysisComplete={handleVisionComplete} />
            )}
          </div>
        ) : (
          <>
            <InsightsPanel insights={insights} />

            <DashboardSummary
              totalSpent={totalSpent}
              prevMonthSpent={insights.find(i => i.type === 'spending_trend')?.value_data.prev_spend || 0}
              topCategory={topCategory}
              transactionCount={transactions.length}
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
              <CategoryBreakdown data={categoryData} />
              <RecurringPanel recurring={recurring} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {ingestMode === 'csv' ? (
                  <CSVUpload onUploadSuccess={fetchData} />
                ) : (
                  <VisionAnalyzer onAnalysisComplete={handleVisionComplete} />
                )}
              </div>
            </div>

            <TransactionTable
              transactions={transactions}
              categories={categories}
              onCategoryUpdate={fetchData}
            />
          </>
        )}
      </Container>
    </div>
  );
}
