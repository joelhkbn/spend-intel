# Spend Intel Setup Script (Fixed Paths)

$pgsqlRoot = "$PSScriptRoot\pgsql\pgsql"
$binDir = "$pgsqlRoot\bin"
$dataDir = "$pgsqlRoot\data"

if (!(Test-Path $dataDir)) {
    Write-Host "Initializing database cluster..."
    & "$binDir\initdb.exe" -D $dataDir -U postgres --auth=trust
}

Write-Host "Starting PostgreSQL..."
& "$binDir\pg_ctl.exe" -D $dataDir -l "$PSScriptRoot\pg_log.txt" start

# Wait for PG to start
Start-Sleep -s 5

Write-Host "Creating database 'spend_intel'..."
# Try to create database if it doesn't exist
& "$binDir\psql.exe" -U postgres -d postgres -c "CREATE DATABASE spend_intel;"

# Set env for migration
$env:DATABASE_URL = "postgresql://postgres@localhost:5432/spend_intel"

Write-Host "Running migrations..."
node migrate.js

Write-Host "Setup Complete! PostgreSql is running at localhost:5432."
Write-Host "--------------------------------------------------------"
Write-Host "To start the app, run:"
Write-Host "`$env:DATABASE_URL='postgresql://postgres@localhost:5432/spend_intel'; `$env:PORT=3001; npm start"
