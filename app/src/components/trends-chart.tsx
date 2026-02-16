'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Complaint } from '@/lib/db';
import { TrendingUp, Calendar, Clock } from "lucide-react";

interface TrendsChartProps {
  complaints: Complaint[];
}

export function TrendsChart({ complaints }: TrendsChartProps) {
  // Calculate complaints per day (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const complaintsPerDay = last7Days.map(date => {
    const count = complaints.filter(c => 
      c.createdAt.split('T')[0] === date
    ).length;
    
    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
    return { date: dayName, count };
  });

  // Category breakdown
  const categoryData = Object.entries(
    complaints.reduce((acc, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  )
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const categoryColors = ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444'];

  // Resolution time trend (last 7 days)
  const resolutionTrend = last7Days.map(date => {
    const dayComplaints = complaints.filter(c => 
      c.resolvedAt && c.resolvedAt.split('T')[0] === date
    );
    
    const avgTime = dayComplaints.length > 0
      ? Math.round(
          dayComplaints.reduce((sum, c) => sum + (c.resolutionTimeMinutes || 0), 0) / dayComplaints.length
        )
      : 0;
    
    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
    return { date: dayName, avgTime };
  });

  return (
    <div className="space-y-6">
      {/* Complaints Per Day */}
      <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="w-5 h-5 text-cyan-400" />
            Complaints Trend (Last 7 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={complaintsPerDay}>
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderColor: '#1e293b', 
                    color: '#f8fafc',
                    borderRadius: '0.5rem'
                  }}
                  cursor={{ stroke: '#334155', strokeWidth: 1 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#06b6d4" 
                  strokeWidth={2}
                  dot={{ fill: '#06b6d4', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span>
              {complaintsPerDay[complaintsPerDay.length - 1].count} complaints today
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Category Breakdown */}
      <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-lg">Top Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical">
                <XAxis 
                  type="number" 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  type="category" 
                  dataKey="category" 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  width={100}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderColor: '#1e293b', 
                    color: '#f8fafc',
                    borderRadius: '0.5rem'
                  }}
                  cursor={{ fill: '#1e293b' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Resolution Time Trend */}
      <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-400" />
            Avg Resolution Time (Minutes)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={resolutionTrend}>
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderColor: '#1e293b', 
                    color: '#f8fafc',
                    borderRadius: '0.5rem'
                  }}
                  cursor={{ stroke: '#334155', strokeWidth: 1 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="avgTime" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 text-sm text-slate-400">
            <span>Target: &lt;120 minutes (manual process baseline)</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
