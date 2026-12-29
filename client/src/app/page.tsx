'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('demo@spendintel.com');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (res.ok) {
        // Store token
        localStorage.setItem('token', data.token);
        router.push('/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', color: 'white'
    }}>
      <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem', background: 'linear-gradient(90deg, #0070f3, #00dfd8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
        Spend Intel
      </h1>
      <form onSubmit={handleLogin} style={{
        background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '12px',
        width: '100%', maxWidth: '350px', border: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: 'none', background: '#222', color: 'white' }}
          />
        </div>
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Password</label>
          <input
            type="password" value={password} onChange={e => setPassword(e.target.value)}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: 'none', background: '#222', color: 'white' }}
          />
        </div>
        {error && <p style={{ color: '#ff4444', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</p>}
        <button type="submit" style={{
          width: '100%', padding: '0.75rem', background: '#0070f3', color: 'white',
          border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold'
        }}>
          Sign In
        </button>
      </form>
    </div>
  );
}
