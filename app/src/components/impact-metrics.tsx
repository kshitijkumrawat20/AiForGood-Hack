'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Clock, ThumbsUp, Copy, Zap } from "lucide-react";
import { ImpactMetrics as ImpactMetricsType } from '@/lib/db';

interface ImpactMetricsProps {
  metrics: ImpactMetricsType;
}

export function ImpactMetrics({ metrics }: ImpactMetricsProps) {
  const resolutionEfficiency = metrics.totalComplaints > 0 
    ? Math.round((metrics.resolvedCount / metrics.totalComplaints) * 100) 
    : 0;

  const resourceSavings = metrics.duplicateCount * 30; // Assume 30 min saved per duplicate

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-purple-900/40 to-slate-900/60 border-purple-800/50 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="text-purple-400" />
            Measurable Impact Metrics
          </CardTitle>
          <CardDescription className="text-slate-400">
            Real-time system performance and community impact
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Average Resolution Time */}
          <MetricRow
            icon={<Clock className="w-5 h-5 text-cyan-400" />}
            label="Avg Resolution Time"
            value={`${metrics.avgResolutionTime} min`}
            comparison="AI-assisted vs Manual (est. 120 min)"
            trend={metrics.avgResolutionTime < 120 ? 'up' : 'down'}
            improvement={metrics.avgResolutionTime < 120 
              ? `${Math.round(((120 - metrics.avgResolutionTime) / 120) * 100)}% faster` 
              : 'Needs improvement'}
          />

          {/* Duplicate Detection */}
          <MetricRow
            icon={<Copy className="w-5 h-5 text-orange-400" />}
            label="Duplicates Detected"
            value={`${metrics.duplicateCount}`}
            comparison={`~${resourceSavings} min saved`}
            trend="up"
            improvement="Resource optimization"
          />

          {/* Sentiment Trend */}
          <MetricRow
            icon={<ThumbsUp className="w-5 h-5 text-green-400" />}
            label="Community Sentiment"
            value={`${(metrics.avgSentimentScore * 100).toFixed(0)}%`}
            comparison="Happiness index"
            trend={metrics.avgSentimentScore > 0.5 ? 'up' : 'down'}
            improvement={metrics.avgSentimentScore > 0.5 ? 'Positive trend' : 'Needs attention'}
          />

          {/* Resolution Efficiency */}
          <MetricRow
            icon={<TrendingUp className="w-5 h-5 text-blue-400" />}
            label="Resolution Efficiency"
            value={`${resolutionEfficiency}%`}
            comparison={`${metrics.resolvedCount}/${metrics.totalComplaints} resolved`}
            trend={resolutionEfficiency > 50 ? 'up' : 'down'}
            improvement={resolutionEfficiency > 50 ? 'Above target' : 'Below target'}
          />

          {/* 24h Activity */}
          <div className="pt-3 border-t border-slate-800/50">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Last 24 Hours</span>
              <span className="text-slate-300 font-medium">
                {metrics.complaintsLast24h} new, {metrics.resolvedLast24h} resolved
              </span>
            </div>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}

function MetricRow({ 
  icon, 
  label, 
  value, 
  comparison, 
  trend, 
  improvement 
}: { 
  icon: React.ReactNode;
  label: string;
  value: string;
  comparison: string;
  trend: 'up' | 'down';
  improvement: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start mb-1">
          <span className="text-sm font-medium text-slate-300">{label}</span>
          <span className="text-lg font-bold text-white">{value}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">{comparison}</span>
          <div className={`flex items-center gap-1 ${trend === 'up' ? 'text-green-400' : 'text-amber-400'}`}>
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{improvement}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
