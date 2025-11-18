-- This migration creates the admin profile after the auth user is created
-- To create the admin account:
-- 1. Create a user in Supabase Auth with email: admin@smec.com and password: admin123
-- 2. Get the user ID from auth.users
-- 3. Run this script with the actual user ID, or use the function below

-- Function to create admin profile (call after creating auth user)
-- Usage: SELECT create_admin_profile('USER_ID_FROM_AUTH_USERS');
CREATE OR REPLACE FUNCTION create_admin_profile(user_id uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role, language_preference)
  VALUES (user_id, 'admin@smec.com', 'System Administrator', 'admin', 'en')
  ON CONFLICT (id) DO UPDATE
  SET role = 'admin',
      full_name = 'System Administrator';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Alternative: If you know the user ID, you can directly insert:
-- INSERT INTO profiles (id, email, full_name, role, language_preference)
-- VALUES ('USER_ID_HERE', 'admin@smec.com', 'System Administrator', 'admin', 'en')
-- ON CONFLICT (id) DO UPDATE
-- SET role = 'admin',
--     full_name = 'System Administrator';

