# Supabase Setup Guide

This guide will help you set up your real Supabase database and migrate from the mock JSON system.

## 🎯 What's Changed

### Before (Mock System)
- ❌ Data stored in `complaints.json` file
- ❌ No persistence in production (Vercel)
- ❌ No real impact metrics
- ❌ Limited scalability

### After (Real Database)
- ✅ PostgreSQL database via Supabase
- ✅ Full persistence and scalability
- ✅ Real-time impact metrics
- ✅ Production-ready

## 📋 Setup Steps

### Step 1: Run the SQL Schema

1. Go to your Supabase project: https://supabase.com/dashboard/project/nrnavlyaxwwmgpdppkfm
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy the entire contents of `supabase-schema.sql`
5. Paste into the SQL editor
6. Click **Run** to execute

This will create:
- `complaints` table with all necessary fields
- Indexes for performance
- `impact_metrics` view for real-time analytics
- Row Level Security policies

### Step 2: Verify Environment Variables

Your `.env` file should already have:

```env
GEMINI_API_KEY = ""

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

✅ These are already configured!

### Step 3: Migrate Existing Data (Optional)

If you want to transfer your existing complaints from `complaints.json` to Supabase:

```bash
cd app
node migrate-to-supabase.js
```

This will:
- Read all complaints from `complaints.json`
- Insert them into your Supabase database
- Skip duplicates automatically
- Show a summary of the migration

### Step 4: Test the Application

```bash
npm run dev
```

Visit:
- **Submit Page**: http://localhost:3000/submit - Submit new complaints
- **Dashboard**: http://localhost:3000/dashboard - View complaints and impact metrics

## 🎯 New Features

### 1. Impact Metrics Dashboard

The dashboard now shows:

- **Average Resolution Time**: AI-assisted vs Manual comparison
- **Duplicate Detection**: Shows resource savings from AI duplicate detection
- **Community Sentiment**: Tracks happiness index from sentiment analysis
- **Resolution Efficiency**: Percentage of resolved complaints
- **24-Hour Activity**: Recent complaint and resolution trends

### 2. Database Functions

New functions available in `src/lib/db.ts`:

```typescript
// Get all complaints
await getComplaints()

// Save a new complaint
await saveComplaint(complaint)

// Update complaint status (auto-calculates resolution time)
await updateComplaintStatus(id, 'Resolved')

// Mark as duplicate
await markAsDuplicate(complaintId, duplicateOfId)

// Get impact metrics
await getImpactMetrics()
```

### 3. Automatic Resolution Time Tracking

When you mark a complaint as "Resolved", the system automatically:
- Records the resolution timestamp
- Calculates time taken (in minutes)
- Updates impact metrics

## 🔍 Verifying Setup

### Check Database Connection

1. Go to Supabase Dashboard → Table Editor
2. You should see the `complaints` table
3. After migration, you should see your data

### Check Impact Metrics View

Run this query in SQL Editor:

```sql
SELECT * FROM impact_metrics;
```

You should see aggregated statistics.

### Test in Application

1. Submit a new complaint via `/submit`
2. Check `/dashboard` to see it appear
3. Verify the Impact Metrics card shows updated data

## 🚀 Production Deployment

### Vercel Environment Variables

When deploying to Vercel, add these environment variables:

1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add:
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

### Security Notes

- ✅ Row Level Security (RLS) is enabled
- ✅ Public read access is allowed (for viewing complaints)
- ✅ Service role key is used for server-side operations
- ⚠️ Never expose `SUPABASE_SERVICE_ROLE_KEY` in client-side code

## 📊 Impact Metrics Explained

### Average Resolution Time
- Tracks how long it takes to resolve complaints
- Compares AI-assisted (your system) vs traditional manual processing
- Lower is better

### Duplicate Detection
- Shows how many duplicate complaints were identified
- Calculates time saved (assumes 30 min per duplicate)
- Demonstrates resource optimization

### Community Sentiment
- Average sentiment score from AI analysis (0-1 scale)
- 0 = Very negative, 1 = Positive/neutral
- Tracks community happiness over time

### Resolution Efficiency
- Percentage of total complaints that are resolved
- Higher percentage = better performance
- Target: >50%

## 🎓 For Hackathon Judges

Highlight these points:

1. **Real Database**: "We migrated from mock JSON to PostgreSQL via Supabase"
2. **Measurable Impact**: "Our dashboard shows concrete metrics: resolution time, duplicate detection, sentiment trends"
3. **Scalability**: "The system can handle thousands of complaints with proper indexing"
4. **Production Ready**: "Full RLS security, environment-based configuration"

## 🐛 Troubleshooting

### "Error fetching complaints"
- Check Supabase credentials in `.env`
- Verify the SQL schema was executed
- Check Supabase logs in Dashboard → Logs

### "Migration failed"
- Ensure `complaints.json` exists
- Check for syntax errors in the JSON file
- Verify Supabase connection

### "Impact metrics showing zeros"
- Submit at least one complaint
- Resolve at least one complaint to see resolution metrics
- Refresh the dashboard page

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Next.js + Supabase Guide](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

---

**Need Help?** Check the Supabase Dashboard logs or console output for detailed error messages.
