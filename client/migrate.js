const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function migrate() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    let retries = 5;
    while (retries > 0) {
        try {
            await client.connect();
            console.log('Connected to database');
            break;
        } catch (err) {
            console.log(`Connection failed, retrying... (${retries} left)`);
            retries--;
            await new Promise(resolve => setTimeout(resolve, 3000));
            if (retries === 0) throw err;
        }
    }

    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        console.log('Applying schema...');
        await client.query(schema);
        console.log('Schema applied successfully');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        await client.end();
    }
}

migrate();
