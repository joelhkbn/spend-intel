'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Container, Button } from '@/components/UI';
import { CSVUpload } from '@/components/CSVUpload';
import { TransactionTable } from '@/components/TransactionTable';
import { RecurringPanel } from '@/components/RecurringPanel';
import { InsightsPanel } from '@/components/InsightsPanel';

export default function Dashboard() {
    const [data, setData] = useState<any>(null);
    const [showUpload, setShowUpload] = useState(false);
    const router = useRouter();

    const fetchData = () => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/');
            return;
        }

        fetch('http://localhost:5000/transactions', {
            headers: { 'Authorization': `Bearer ${token}` }
        })
            .then(res => {
                if (res.status === 401) {
                    localStorage.removeItem('token');
                    router.push('/');
                    return null;
                }
                return res.json();
            })
            .then(data => {
                if (data) setData(data);
            });
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (!data) return <div style={{ color: 'white', padding: '2rem', textAlign: 'center' }}>Loading...</div>;

    return (
        <Container style={{ paddingBottom: '4rem' }}>
            <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 'bold', background: 'linear-gradient(90deg, #fff, #bbb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: 0 }}>
                        Dashboard
                    </h1>
                    <p style={{ color: 'var(--secondary)', opacity: 0.8 }}>Welcome back</p>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <Button variant={showUpload ? 'secondary' : 'primary'} onClick={() => setShowUpload(!showUpload)}>
                        {showUpload ? 'Close Upload' : 'Upload CSV'}
                    </Button>
                    <Button variant="secondary" onClick={() => { localStorage.removeItem('token'); router.push('/'); }}>Logout</Button>
                </div>
            </header>

            {showUpload && (
                <div style={{ marginBottom: '2rem' }}>
                    <CSVUpload onUploadSuccess={() => { setShowUpload(false); fetchData(); }} />
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <TransactionTable initialTransactions={data.transactions} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <InsightsPanel insights={data.insights || []} />
                    <RecurringPanel subscriptions={data.recurring || []} />
                </div>
            </div>
        </Container>
    );
}
