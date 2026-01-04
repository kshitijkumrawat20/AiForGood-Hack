import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'complaints.json');

// In-memory cache for Vercel/Serverless environment where FS helps might be read-only
let globalCache: Complaint[] = [];
let isInitialized = false;

export interface Complaint {
  id: string;
  description: string;
  category: string;
  urgency: 'Critical' | 'High' | 'Medium' | 'Low';
  location?: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  createdAt: string;
  aiAnalysis?: any;
}

function initDB() {
  if (isInitialized) return;
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8');
      globalCache = JSON.parse(data);
    }
  } catch (e) {
    console.warn("Could not read from filesystem (expected in Vercel file system). Using in-memory DB.");
    globalCache = [];
  }
  isInitialized = true;
}

export function getComplaints(): Complaint[] {
  initDB();
  return globalCache;
}

export function saveComplaint(complaint: Complaint) {
  initDB();
  globalCache.push(complaint);

  // Try to persist to disk (works locally, fails gracefully on Vercel)
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(globalCache, null, 2));
  } catch (error) {
    // Ignore write errors in production/serverless
    console.warn("Failed to write to disk. This is normal in Vercel.");
  }

  return complaint;
}
