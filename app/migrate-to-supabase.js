/**
 * Migration script to transfer data from complaints.json to Supabase
 * Run this once: node migrate-to-supabase.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function migrate() {
  console.log('🚀 Starting migration from complaints.json to Supabase...\n');

  // Read existing complaints
  const jsonPath = path.join(__dirname, 'complaints.json');
  
  if (!fs.existsSync(jsonPath)) {
    console.log('⚠️  No complaints.json found. Starting with empty database.');
    return;
  }

  const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  console.log(`📊 Found ${jsonData.length} complaints to migrate\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const complaint of jsonData) {
    try {
      const { data, error } = await supabase
        .from('complaints')
        .insert({
          id: complaint.id,
          description: complaint.description,
          category: complaint.category,
          urgency: complaint.urgency,
          location: complaint.location || null,
          status: complaint.status,
          created_at: complaint.createdAt,
          ai_analysis: complaint.aiAnalysis || null,
          sentiment_score: complaint.aiAnalysis?.sentiment_score || null
        });

      if (error) {
        // Check if it's a duplicate key error
        if (error.code === '23505') {
          console.log(`⏭️  Skipping duplicate: ${complaint.id}`);
        } else {
          throw error;
        }
      } else {
        successCount++;
        console.log(`✅ Migrated: ${complaint.id} - ${complaint.description.substring(0, 50)}...`);
      }
    } catch (err) {
      errorCount++;
      console.error(`❌ Error migrating ${complaint.id}:`, err.message);
    }
  }

  console.log('\n📈 Migration Summary:');
  console.log(`   ✅ Successfully migrated: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);
  console.log(`   📊 Total processed: ${jsonData.length}`);
  console.log('\n✨ Migration complete!');
}

migrate().catch(console.error);
