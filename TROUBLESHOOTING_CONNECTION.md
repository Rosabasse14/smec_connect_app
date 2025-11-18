# Troubleshooting Database Connection Issues

## Error: `connect ETIMEDOUT`

This error means the script cannot reach the Supabase database server. Here are the solutions:

## Solution 1: Whitelist Your IP Address

Supabase blocks connections from IPs that aren't whitelisted.

### Steps:

1. **Get your current IP address:**
   ```powershell
   # In PowerShell
   (Invoke-WebRequest -Uri "https://api.ipify.org").Content
   ```

2. **Add IP to Supabase:**
   - Go to Supabase Dashboard
   - Navigate to **Settings** > **Database**
   - Scroll to **Connection Pooling** or **Network Restrictions**
   - Click **Add IP** or **Allow IP**
   - Enter your IP address
   - Save changes

3. **Wait a few minutes** for changes to propagate

4. **Try again:**
   ```powershell
   npm run migrate
   ```

## Solution 2: Use Connection Pooling (Recommended)

Supabase provides connection pooling which is more reliable:

1. Go to Supabase Dashboard > **Settings** > **Database**
2. Find **Connection Pooling** section
3. Copy the **Connection Pooler URI** (not the direct URI)
4. It should look like:
   ```
   postgresql://postgres.xxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
   ```
5. Update your `.env` file:
   ```
   DATABASE_URL=postgresql://postgres.xxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
   ```

## Solution 3: Use Transaction Mode (Port 5432)

If using connection pooling, try transaction mode:

1. Use port **5432** instead of **6543**
2. Update connection string:
   ```
   DATABASE_URL=postgresql://postgres.xxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres?pgbouncer=true
   ```

## Solution 4: Check Firewall/Antivirus

Your firewall or antivirus might be blocking the connection:

1. **Temporarily disable firewall** to test
2. **Add exception** for Node.js/PostgreSQL
3. **Check Windows Firewall** settings

## Solution 5: Use Supabase Dashboard SQL Editor Instead

If connection issues persist, use the web interface:

1. Go to Supabase Dashboard > **SQL Editor**
2. Open `project/supabase/migrations/APPLY_ALL_MIGRATIONS.sql`
3. Copy and paste the SQL
4. Click **Run**

This bypasses network restrictions.

## Solution 6: Update Migration Script for Better Error Handling

The script can be updated to:
- Try connection pooling first
- Fall back to direct connection
- Show clearer error messages

## Quick Test: Verify Connection

Test if you can reach Supabase:

```powershell
# Test HTTPS connection
Test-NetConnection -ComputerName nyjoeyzeyiibhqrgyons.supabase.co -Port 443

# Test PostgreSQL port (might be blocked)
Test-NetConnection -ComputerName db.nyjoeyzeyiibhqrgyons.supabase.co -Port 5432
```

## Alternative: Use Supabase CLI

If direct connection doesn't work, use Supabase CLI:

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref nyjoeyzeyiibhqrgyons

# Apply migrations
supabase db push
```

This uses the Supabase API instead of direct database connection.

