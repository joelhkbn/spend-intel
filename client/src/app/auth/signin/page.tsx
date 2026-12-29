'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button, Container } from '@/components/UI';
import { Lock } from 'lucide-react';

export default function SignIn() {
    const [email, setEmail] = useState('demo@spendintel.com');
    const [password, setPassword] = useState('password');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const res = await signIn('credentials', {
            email,
            password,
            redirect: false,
        });

        if (res?.error) {
            setError('Invalid credentials');
        } else {
            router.push('/');
            router.refresh();
        }
    };

    return (
        <Container style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <Card className="glass" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{
                        width: '48px', height: '48px', background: 'var(--primary)',
                        borderRadius: '12px', margin: '0 auto 1rem', display: 'flex',
                        alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Lock color="white" size={24} />
                    </div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Welcome Back</h1>
                    <p style={{ color: 'var(--secondary)' }}>Sign in to continue to Spend Intel</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={{
                                width: '100%', padding: '0.75rem', borderRadius: '8px',
                                border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)',
                                color: 'var(--foreground)'
                            }}
                        />
                    </div>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{
                                width: '100%', padding: '0.75rem', borderRadius: '8px',
                                border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)',
                                color: 'var(--foreground)'
                            }}
                        />
                    </div>

                    {error && (
                        <div style={{ marginBottom: '1rem', color: 'var(--error)', fontSize: '0.9rem', textAlign: 'center' }}>
                            {error}
                        </div>
                    )}

                    <Button variant="primary" style={{ width: '100%' }}>Sign In</Button>
                </form>

                <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--secondary)' }}>
                    <p>Demo Credentials:</p>
                    <p>Email: demo@spendintel.com</p>
                    <p>Password: password</p>
                </div>
            </Card>
        </Container>
    );
}
