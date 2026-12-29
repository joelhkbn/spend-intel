const { Client } = require('pg');

async function seedUser() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        await client.connect();
        console.log('Connected to database');

        // Check if user exists
        const checkRes = await client.query('SELECT id FROM users WHERE id = 1');
        if (checkRes.rows.length === 0) {
            console.log('Creating default user...');
            // Password hash for 'password' (bcrypt) - generic placeholder or just a dummy hash since we are bypassing auth
            const dummyHash = '$2b$10$EpRnTzVlqHNP0.fKb.U/../.Xw/..';
            await client.query(`
            INSERT INTO users (id, email, password_hash, created_at)
            VALUES (1, 'demo@spendintel.com', $1, NOW())
        `, [dummyHash]);
            console.log('Default user (ID: 1) created.');
        } else {
            console.log('Default user already exists.');
        }

    } catch (err) {
        console.error('Seeding failed:', err);
    } finally {
        await client.end();
    }
}

seedUser();
