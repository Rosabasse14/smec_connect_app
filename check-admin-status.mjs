import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from 'dotenv';
import pg from 'pg';

const { Pool } = pg;

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get database connection details
let databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

// Try to construct from Supabase URL if available
if (!databaseUrl && process.env.VITE_SUPABASE_URL) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const match = supabaseUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
  if (match && process.env.SUPABASE_DB_PASSWORD) {
    const projectRef = match[1];
    databaseUrl = `postgresql://postgres:${process.env.SUPABASE_DB_PASSWORD}@db.${projectRef}.supabase.co:5432/postgres`;
  }
}

if (!databaseUrl) {
  console.error('❌ Error: DATABASE_URL or SUPABASE_DB_URL not found in .env file');
  process.exit(1);
}

async function checkAdminStatus() {
  console.log('🔍 Checking admin account status...\n');

  let pool;
  try {
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: { rejectUnauthorized: false }
    });

    // Check for admin user in auth.users
    console.log('1️⃣ Checking auth.users for admin@smec.com...');
    const { rows: authUsers } = await pool.query(`
      SELECT id, email, created_at, email_confirmed_at
      FROM auth.users
      WHERE email = 'admin@smec.com';
    `);

    if (authUsers.length === 0) {
      console.log('❌ No admin user found in auth.users');
      console.log('\n📝 To create the admin user:');
      console.log('   1. Go to Supabase Dashboard > Authentication > Users');
      console.log('   2. Click "Add User" or "Create User"');
      console.log('   3. Email: admin@smec.com');
      console.log('   4. Password: admin123');
      console.log('   5. Auto Confirm: ✅\n');
      return;
    }

    const adminUserId = authUsers[0].id;
    console.log(`✅ Found admin user: ${adminUserId}`);
    console.log(`   Email: ${authUsers[0].email}`);
    console.log(`   Created: ${authUsers[0].created_at}`);
    console.log(`   Confirmed: ${authUsers[0].email_confirmed_at ? 'Yes' : 'No'}\n`);

    // Check for profile
    console.log('2️⃣ Checking profiles table...');
    const { rows: profiles } = await pool.query(`
      SELECT id, email, full_name, role, created_at
      FROM profiles
      WHERE id = $1;
    `, [adminUserId]);

    if (profiles.length === 0) {
      console.log('❌ No profile found for admin user');
      console.log('\n📝 Creating admin profile...');
      
      const { error } = await pool.query(`
        SELECT create_admin_profile($1);
      `, [adminUserId]);

      if (error) {
        console.error('❌ Error creating profile:', error.message);
        console.log('\n📝 Manual fix - Run in SQL Editor:');
        console.log(`   SELECT create_admin_profile('${adminUserId}');`);
        return;
      }

      console.log('✅ Admin profile created!\n');
      
      // Reload profile
      const { rows: newProfiles } = await pool.query(`
        SELECT id, email, full_name, role, created_at
        FROM profiles
        WHERE id = $1;
      `, [adminUserId]);

      if (newProfiles.length > 0) {
        const profile = newProfiles[0];
        console.log('📋 Profile Details:');
        console.log(`   ID: ${profile.id}`);
        console.log(`   Email: ${profile.email}`);
        console.log(`   Name: ${profile.full_name}`);
        console.log(`   Role: ${profile.role}`);
        console.log(`   Created: ${profile.created_at}\n`);
      }
    } else {
      const profile = profiles[0];
      console.log('✅ Profile found:');
      console.log(`   ID: ${profile.id}`);
      console.log(`   Email: ${profile.email}`);
      console.log(`   Name: ${profile.full_name}`);
      console.log(`   Role: ${profile.role}`);
      console.log(`   Created: ${profile.created_at}\n`);

      if (profile.role !== 'admin') {
        console.log('⚠️  Profile role is not "admin"!');
        console.log(`   Current role: "${profile.role}"`);
        console.log('\n📝 Fixing role...');
        
        const { error } = await pool.query(`
          UPDATE profiles
          SET role = 'admin',
              full_name = 'System Administrator'
          WHERE id = $1;
        `, [adminUserId]);

        if (error) {
          console.error('❌ Error updating role:', error.message);
          console.log('\n📝 Manual fix - Run in SQL Editor:');
          console.log(`   UPDATE profiles SET role = 'admin' WHERE id = '${adminUserId}';`);
          return;
        }

        console.log('✅ Role updated to "admin"!\n');
      } else {
        console.log('✅ Role is correctly set to "admin"\n');
      }
    }

    // Final verification
    console.log('3️⃣ Final verification...');
    const { rows: finalCheck } = await pool.query(`
      SELECT id, email, full_name, role
      FROM profiles
      WHERE id = $1 AND role = 'admin';
    `, [adminUserId]);

    if (finalCheck.length > 0) {
      console.log('✅ Admin account is properly configured!');
      console.log('\n📝 Next steps:');
      console.log('   1. Log out of your current session (if logged in)');
      console.log('   2. Log in with:');
      console.log('      Email: admin@smec.com');
      console.log('      Password: admin123');
      console.log('   3. You should see the "Admin" tab in navigation');
      console.log('   4. If not, refresh the page or clear browser cache\n');
    } else {
      console.log('❌ Something went wrong. Please check the errors above.\n');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

checkAdminStatus();

