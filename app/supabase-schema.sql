-- Create complaints table
CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  urgency TEXT NOT NULL CHECK (urgency IN ('Critical', 'High', 'Medium', 'Low')),
  location TEXT,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  ai_analysis JSONB,
  
  -- Impact tracking fields
  resolution_time_minutes INTEGER,
  is_duplicate BOOLEAN DEFAULT FALSE,
  duplicate_of TEXT REFERENCES complaints(id),
  sentiment_score DECIMAL(3,2)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_urgency ON complaints(urgency);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at);
CREATE INDEX IF NOT EXISTS idx_complaints_duplicate ON complaints(is_duplicate);

-- Create a view for impact metrics
CREATE OR REPLACE VIEW impact_metrics AS
SELECT 
  COUNT(*) as total_complaints,
  COUNT(*) FILTER (WHERE status = 'Resolved') as resolved_count,
  COUNT(*) FILTER (WHERE status = 'Pending') as pending_count,
  COUNT(*) FILTER (WHERE urgency = 'Critical') as critical_count,
  COUNT(*) FILTER (WHERE is_duplicate = true) as duplicate_count,
  AVG(resolution_time_minutes) FILTER (WHERE resolution_time_minutes IS NOT NULL) as avg_resolution_time,
  AVG(sentiment_score) FILTER (WHERE sentiment_score IS NOT NULL) as avg_sentiment_score,
  COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') as complaints_last_24h,
  COUNT(*) FILTER (WHERE status = 'Resolved' AND resolved_at >= NOW() - INTERVAL '24 hours') as resolved_last_24h
FROM complaints;

-- Enable Row Level Security (RLS)
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust based on your auth needs)
CREATE POLICY "Enable all access for authenticated users" ON complaints
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create policy for anonymous read access (if needed)
CREATE POLICY "Enable read access for all users" ON complaints
  FOR SELECT
  USING (true);
