import { supabaseAdmin } from './supabase';

export interface Complaint {
  id: string;
  description: string;
  category: string;
  urgency: 'Critical' | 'High' | 'Medium' | 'Low';
  location?: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  createdAt: string;
  resolvedAt?: string;
  aiAnalysis?: any;
  resolutionTimeMinutes?: number;
  isDuplicate?: boolean;
  duplicateOf?: string;
  sentimentScore?: number;
}

export interface ImpactMetrics {
  totalComplaints: number;
  resolvedCount: number;
  pendingCount: number;
  criticalCount: number;
  duplicateCount: number;
  avgResolutionTime: number;
  avgSentimentScore: number;
  complaintsLast24h: number;
  resolvedLast24h: number;
}

export async function getComplaints(): Promise<Complaint[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map(row => ({
      id: row.id,
      description: row.description,
      category: row.category,
      urgency: row.urgency,
      location: row.location,
      status: row.status,
      createdAt: row.created_at,
      resolvedAt: row.resolved_at,
      aiAnalysis: row.ai_analysis,
      resolutionTimeMinutes: row.resolution_time_minutes,
      isDuplicate: row.is_duplicate,
      duplicateOf: row.duplicate_of,
      sentimentScore: row.sentiment_score
    }));
  } catch (error) {
    console.error('Error fetching complaints:', error);
    return [];
  }
}

export async function saveComplaint(complaint: Complaint): Promise<Complaint> {
  try {
    const { data, error } = await supabaseAdmin
      .from('complaints')
      .insert({
        id: complaint.id,
        description: complaint.description,
        category: complaint.category,
        urgency: complaint.urgency,
        location: complaint.location,
        status: complaint.status,
        created_at: complaint.createdAt,
        ai_analysis: complaint.aiAnalysis,
        sentiment_score: complaint.aiAnalysis?.sentiment_score
      })
      .select()
      .single();

    if (error) throw error;

    return complaint;
  } catch (error) {
    console.error('Error saving complaint:', error);
    throw error;
  }
}

export async function updateComplaintStatus(
  id: string, 
  status: 'Pending' | 'In Progress' | 'Resolved'
): Promise<void> {
  try {
    const updates: any = { status };
    
    // If resolving, calculate resolution time
    if (status === 'Resolved') {
      const { data: complaint } = await supabaseAdmin
        .from('complaints')
        .select('created_at')
        .eq('id', id)
        .single();
      
      if (complaint) {
        const createdAt = new Date(complaint.created_at);
        const resolvedAt = new Date();
        const resolutionTimeMinutes = Math.round((resolvedAt.getTime() - createdAt.getTime()) / 60000);
        
        updates.resolved_at = resolvedAt.toISOString();
        updates.resolution_time_minutes = resolutionTimeMinutes;
      }
    }

    const { error } = await supabaseAdmin
      .from('complaints')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating complaint status:', error);
    throw error;
  }
}

export async function markAsDuplicate(complaintId: string, duplicateOfId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from('complaints')
      .update({
        is_duplicate: true,
        duplicate_of: duplicateOfId
      })
      .eq('id', complaintId);

    if (error) throw error;
  } catch (error) {
    console.error('Error marking as duplicate:', error);
    throw error;
  }
}

export async function getImpactMetrics(): Promise<ImpactMetrics> {
  try {
    const { data, error } = await supabaseAdmin
      .from('impact_metrics')
      .select('*')
      .single();

    if (error) throw error;

    return {
      totalComplaints: data.total_complaints || 0,
      resolvedCount: data.resolved_count || 0,
      pendingCount: data.pending_count || 0,
      criticalCount: data.critical_count || 0,
      duplicateCount: data.duplicate_count || 0,
      avgResolutionTime: Math.round(data.avg_resolution_time || 0),
      avgSentimentScore: parseFloat((data.avg_sentiment_score || 0).toFixed(2)),
      complaintsLast24h: data.complaints_last_24h || 0,
      resolvedLast24h: data.resolved_last_24h || 0
    };
  } catch (error) {
    console.error('Error fetching impact metrics:', error);
    return {
      totalComplaints: 0,
      resolvedCount: 0,
      pendingCount: 0,
      criticalCount: 0,
      duplicateCount: 0,
      avgResolutionTime: 0,
      avgSentimentScore: 0,
      complaintsLast24h: 0,
      resolvedLast24h: 0
    };
  }
}
