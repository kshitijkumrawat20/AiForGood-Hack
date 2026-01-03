import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'complaints.json');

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

export function getComplaints(): Complaint[] {
  if (!fs.existsSync(DB_PATH)) {
    return [];
  }
  const data = fs.readFileSync(DB_PATH, 'utf-8');
  try {
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

export function saveComplaint(complaint: Complaint) {
  const complaints = getComplaints();
  complaints.push(complaint);
  fs.writeFileSync(DB_PATH, JSON.stringify(complaints, null, 2));
  return complaint;
}
