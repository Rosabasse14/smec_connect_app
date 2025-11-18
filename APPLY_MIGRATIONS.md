# How to Apply Migrations

Since Supabase CLI is not installed, you can apply the migrations directly through the Supabase Dashboard.

## Option 1: Apply Combined Migration (Recommended)

1. Open your **Supabase Dashboard**
2. Navigate to **SQL Editor**
3. Open the file: `project/supabase/migrations/APPLY_ALL_MIGRATIONS.sql`
4. Copy the entire contents of the file
5. Paste it into the SQL Editor
6. Click **Run** to execute the migration

This will apply all the new migrations at once.

## Option 2: Apply Migrations Individually

If you prefer to apply migrations one at a time:

### Migration 1: Message Deletion and Admin Policies

1. Open `project/supabase/migrations/20251114000000_add_message_deletion_and_admin.sql`
2. Copy the contents
3. Paste into Supabase SQL Editor
4. Click **Run**

### Migration 2: Admin Account Helper Function

1. Open `project/supabase/migrations/20251114000001_create_admin_account.sql`
2. Copy the contents
3. Paste into Supabase SQL Editor
4. Click **Run**

## Verify Migration Success

After applying the migrations, verify they were successful:

```sql
-- Check if policies exist
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('messages', 'profiles', 'events', 'resources', 'notifications')
ORDER BY tablename, policyname;

-- Check if function exists
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'create_admin_profile';
```

## Next Steps

After applying the migrations:

1. Follow the instructions in `ADMIN_SETUP.md` to create the admin user account
2. Test the delete message functionality in the chat
3. Log in as admin and verify the Admin Panel is accessible

## Troubleshooting

If you encounter errors:

- **Policy already exists**: The `DROP POLICY IF EXISTS` statements should handle this, but if you see errors, you can manually drop policies first
- **Function already exists**: The `CREATE OR REPLACE FUNCTION` should handle this automatically
- **Permission errors**: Make sure you're running the SQL as a database administrator or with sufficient privileges

