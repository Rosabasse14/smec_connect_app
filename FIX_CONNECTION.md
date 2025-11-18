# Fix Connection Timeout Error

## Your Current IP: `143.105.152.81`

## Quick Fix: Use Connection Pooler (Recommended)

The connection pooler is more reliable and doesn't require IP whitelisting.

### Steps:

1. **Go to Supabase Dashboard**
   - Navigate to **Settings** > **Database**
   - Scroll to **Connection Pooling** section

2. **Copy the Connection Pooler URI**
   - It looks like: `postgresql://postgres.xxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres`
   - Use **Session mode** (port 6543) or **Transaction mode** (port 5432)

3. **Update your `.env` file:**
   ```
   DATABASE_URL=postgresql://postgres.xxx:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
   ```

4. **Run migration again:**
   ```powershell
   npm run migrate
   ```

## Alternative: Whitelist Your IP

If you prefer to use direct connection:

1. **Go to Supabase Dashboard** > **Settings** > **Database**
2. **Find "Network Restrictions" or "Allowed IPs"**
3. **Add your IP:** `143.105.152.81`
4. **Save and wait 1-2 minutes**
5. **Run migration again**

## If Still Not Working

Use Supabase Dashboard SQL Editor instead:
1. Go to **SQL Editor** in Supabase Dashboard
2. Open `project/supabase/migrations/APPLY_ALL_MIGRATIONS.sql`
3. Copy and paste the SQL
4. Click **Run**

This bypasses all network restrictions.

