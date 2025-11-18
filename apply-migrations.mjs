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
  // Extract project ref from Supabase URL (e.g., https://xxx.supabase.co -> xxx)
  const match = supabaseUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
  if (match && process.env.SUPABASE_DB_PASSWORD) {
    const projectRef = match[1];
    databaseUrl = `postgresql://postgres:${process.env.SUPABASE_DB_PASSWORD}@db.${projectRef}.supabase.co:5432/postgres`;
    console.log('📝 Constructed DATABASE_URL from VITE_SUPABASE_URL and SUPABASE_DB_PASSWORD');
  }
}

if (!databaseUrl) {
  console.error('❌ Error: DATABASE_URL or SUPABASE_DB_URL not found in .env file');
  console.error('\n📝 To get your database URL:');
  console.error('   Option 1: Add DATABASE_URL directly');
  console.error('   1. Go to Supabase Dashboard > Settings > Database');
  console.error('   2. Find "Connection string" section');
  console.error('   3. Copy the "URI" connection string');
  console.error('   4. Add to .env file as:');
  console.error('      DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres');
  console.error('      Replace [YOUR-PASSWORD] with your database password');
  console.error('      Replace [PROJECT-REF] with your project reference');
  console.error('\n   Option 2: Add SUPABASE_DB_PASSWORD (if VITE_SUPABASE_URL exists)');
  console.error('   Add to .env file as:');
  console.error('      SUPABASE_DB_PASSWORD=your_database_password');
  console.error('   The script will construct DATABASE_URL automatically\n');
  
  // Show what env vars are available
  console.error('📋 Current environment variables found:');
  const envVars = Object.keys(process.env).filter(k => 
    k.includes('SUPABASE') || k.includes('DATABASE')
  );
  if (envVars.length > 0) {
    envVars.forEach(k => {
      const value = process.env[k];
      // Mask sensitive values
      const masked = k.includes('PASSWORD') || k.includes('KEY') || k.includes('SECRET')
        ? value ? '*'.repeat(Math.min(value.length, 20)) : 'not set'
        : value || 'not set';
      console.error(`      ${k}=${masked}`);
    });
  } else {
    console.error('      (No Supabase/Database env vars found)');
  }
  console.error('');
  process.exit(1);
}

async function applyMigrations() {
  console.log('🚀 Starting migration application...\n');

  let pool;
  try {
    // Create PostgreSQL connection pool
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: {
        rejectUnauthorized: false
      }
    });

    // Test connection
    console.log('📡 Connecting to database...');
    await pool.query('SELECT NOW()');
    console.log('✅ Connected successfully!\n');

    // Check if base schema exists
    console.log('🔍 Checking if base schema exists...');
    const { rows: tableCheck } = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'messages'
      );
    `);
    
    const baseSchemaExists = tableCheck[0].exists;
    
    if (!baseSchemaExists) {
      console.log('⚠️  Base schema not found. Applying base schema first...\n');
      const baseSchemaPath = join(__dirname, 'supabase', 'migrations', '20251109182508_create_smec_schema.sql');
      const baseSchemaSQL = readFileSync(baseSchemaPath, 'utf-8');
      await pool.query(baseSchemaSQL);
      console.log('✅ Base schema applied\n');
      
      // Apply other base migrations
      const otherMigrations = [
        '20251113123000_update_resources_policies.sql',
        '20251113130500_create_conversation_hides.sql'
      ];
      
      for (const migrationFile of otherMigrations) {
        console.log(`📄 Applying ${migrationFile}...`);
        const migrationPath = join(__dirname, 'supabase', 'migrations', migrationFile);
        const migrationSQL = readFileSync(migrationPath, 'utf-8');
        await pool.query(migrationSQL);
        console.log(`✅ ${migrationFile} applied\n`);
      }
    } else {
      console.log('✅ Base schema exists, skipping base migrations\n');
    }

    // Read the new migrations file
    const migrationPath = join(__dirname, 'supabase', 'migrations', 'APPLY_ALL_MIGRATIONS.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    console.log('📄 Reading new migrations file...');
    console.log(`   File: ${migrationPath}\n`);

    // Remove comments and split into statements
    // We'll execute the entire SQL as one transaction
    console.log('⏳ Executing migration SQL...\n');

    // Execute the migration
    await pool.query(migrationSQL);

    console.log('✅ Migration executed successfully!\n');

    // Verify policies were created
    console.log('🔍 Verifying migration...');
    const policiesResult = await pool.query(`
      SELECT schemaname, tablename, policyname 
      FROM pg_policies 
      WHERE tablename IN ('messages', 'profiles', 'events', 'resources', 'notifications')
      AND policyname LIKE '%admin%' OR policyname LIKE '%delete%'
      ORDER BY tablename, policyname;
    `);

    if (policiesResult.rows.length > 0) {
      console.log(`✅ Found ${policiesResult.rows.length} new policies\n`);
    }

    // Verify function was created
    const functionResult = await pool.query(`
      SELECT proname 
      FROM pg_proc 
      WHERE proname = 'create_admin_profile';
    `);

    if (functionResult.rows.length > 0) {
      console.log('✅ Admin profile function created\n');
    }

    console.log('🎉 Migrations applied successfully!\n');
    console.log('📝 Next steps:');
    console.log('   1. Go to Supabase Dashboard > Authentication > Users');
    console.log('   2. Create a new user with:');
    console.log('      Email: admin@smec.com');
    console.log('      Password: admin123');
    console.log('      Auto Confirm: ✅');
    console.log('   3. Copy the User UID from the created user');
    console.log('   4. Run in SQL Editor:');
    console.log('      SELECT create_admin_profile(\'YOUR_USER_ID_HERE\');\n');

  } catch (error) {
    console.error('\n❌ Error applying migrations:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
    if (error.position) {
      console.error(`   Error position: ${error.position}`);
    }
    console.error('\n💡 Troubleshooting:');
    console.error('   - Verify DATABASE_URL is correct in .env file');
    console.error('   - Check that your database password is correct');
    console.error('   - Ensure your IP is allowed in Supabase Dashboard > Settings > Database\n');
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run migrations
applyMigrations();
