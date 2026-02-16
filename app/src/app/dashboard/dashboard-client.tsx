'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, AlertTriangle, CheckCircle, Clock, Globe, Languages, MapPin, Download, FileText } from "lucide-react";
import { Complaint, ImpactMetrics } from '@/lib/db';
import { ScrollArea } from "@/components/ui/scroll-area";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ImpactMetrics as ImpactMetricsComponent } from '@/components/impact-metrics';
import { TrendsChart } from '@/components/trends-chart';
import { ComplaintsMap } from '@/components/complaints-map';
import { updateComplaintStatusAction } from '../actions';
import { toast } from 'sonner';
import { exportToCSV, exportSummary } from '@/lib/export-utils';
import { supabase } from '@/lib/supabase';

import { AdminChatbot } from '@/components/admin-chatbot';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Utility function for consistent date formatting (avoids hydration mismatch)
function formatDate(dateString: string): string {
    const date = new Date(dateString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
}

interface DashboardClientProps {
    initialComplaints: Complaint[];
    impactMetrics: ImpactMetrics;
}

export default function DashboardClient({ initialComplaints, impactMetrics }: DashboardClientProps) {
    const [complaints, setComplaints] = useState(initialComplaints);
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [showMap, setShowMap] = useState(false);
    const [activeTab, setActiveTab] = useState<'feed' | 'trends'>('feed');

    const filteredComplaints = complaints.filter(c => {
        const matchesFilter = filter === 'All' || c.urgency === filter || c.status === filter;
        const matchesSearch = c.description.toLowerCase().includes(search.toLowerCase()) ||
            c.category.toLowerCase().includes(search.toLowerCase());
        return matchesFilter && matchesSearch;
    });

    const criticalCount = complaints.filter(c => c.urgency === 'Critical').length;
    const pendingCount = complaints.filter(c => c.status === 'Pending').length;
    const resolvedCount = complaints.filter(c => c.status === 'Resolved').length;

    // Real-time subscription
    useEffect(() => {
        const channel = supabase
            .channel('complaints-changes')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'complaints'
                },
                (payload) => {
                    const newComplaint: Complaint = {
                        id: payload.new.id,
                        description: payload.new.description,
                        category: payload.new.category,
                        urgency: payload.new.urgency,
                        location: payload.new.location,
                        status: payload.new.status,
                        createdAt: payload.new.created_at,
                        resolvedAt: payload.new.resolved_at,
                        aiAnalysis: payload.new.ai_analysis,
                        resolutionTimeMinutes: payload.new.resolution_time_minutes,
                        isDuplicate: payload.new.is_duplicate,
                        duplicateOf: payload.new.duplicate_of,
                        sentimentScore: payload.new.sentiment_score
                    };
                    
                    setComplaints(prev => [newComplaint, ...prev]);
                    
                    // Show toast notification
                    toast.info(
                        `New ${newComplaint.urgency} complaint: ${newComplaint.category}`,
                        {
                            description: newComplaint.aiAnalysis?.summary || newComplaint.description.substring(0, 50) + '...',
                            duration: 5000,
                        }
                    );
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'complaints'
                },
                (payload) => {
                    setComplaints(prev =>
                        prev.map(c =>
                            c.id === payload.new.id
                                ? {
                                    ...c,
                                    status: payload.new.status,
                                    resolvedAt: payload.new.resolved_at,
                                    resolutionTimeMinutes: payload.new.resolution_time_minutes
                                }
                                : c
                        )
                    );
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 overflow-x-hidden max-w-[100vw]">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">Command Center</h1>
                    <p className="text-slate-400">Real-time grievance monitoring and resolution.</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                    <Button 
                        variant="outline" 
                        className="border-slate-800 text-slate-300"
                        onClick={() => {
                            exportToCSV(filteredComplaints);
                            toast.success('CSV exported successfully!');
                        }}
                    >
                        <Download className="w-4 h-4 mr-2" />
                        Export CSV
                    </Button>
                    <Button 
                        variant="outline" 
                        className="border-slate-800 text-slate-300"
                        onClick={() => {
                            exportSummary(complaints, impactMetrics);
                            toast.success('Summary report exported!');
                        }}
                    >
                        <FileText className="w-4 h-4 mr-2" />
                        Summary Report
                    </Button>
                    <Button 
                        className="bg-cyan-600 hover:bg-cyan-500"
                        onClick={() => setShowMap(true)}
                    >
                        <MapPin className="w-4 h-4 mr-2" />
                        Live Map View
                    </Button>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <StatsCard
                    title="Total Complaints"
                    value={complaints.length}
                    change="+12%"
                    icon={<Clock className="text-blue-400" />}
                />
                <StatsCard
                    title="Critical Issues"
                    value={criticalCount}
                    change="+5%"
                    icon={<AlertTriangle className="text-red-500" />}
                    alert={true}
                />
                <StatsCard
                    title="Pending Actions"
                    value={pendingCount}
                    icon={<Clock className="text-yellow-400" />}
                />
                <StatsCard
                    title="Resolved Today"
                    value={resolvedCount}
                    change="+8%"
                    icon={<CheckCircle className="text-green-400" />}
                />
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Feed Column */}
                <div className="lg:col-span-2 space-y-6 min-w-0">

                    {/* Tab Switcher */}
                    <div className="flex gap-2 bg-slate-900/50 p-1 rounded-xl border border-slate-800 w-fit">
                        <button
                            onClick={() => setActiveTab('feed')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'feed'
                                    ? 'bg-cyan-600 text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            Complaints Feed
                        </button>
                        <button
                            onClick={() => setActiveTab('trends')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'trends'
                                    ? 'bg-cyan-600 text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            📊 Trends & Analytics
                        </button>
                    </div>

                    {/* Toolbar - Only show for feed */}
                    {activeTab === 'feed' && (
                        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-800 backdrop-blur-sm">
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Search grievances..."
                                    className="pl-9 bg-slate-950 border-slate-800 text-slate-200 focus:border-cyan-500"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-2 w-full sm:w-auto">
                                <Select value={filter} onValueChange={setFilter}>
                                    <SelectTrigger className="w-[180px] bg-slate-950 border-slate-800 text-slate-200">
                                        <Filter className="w-4 h-4 mr-2" /> <SelectValue placeholder="Filter By" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                                        <SelectItem value="All">All View</SelectItem>
                                        <SelectItem value="Critical">Critical Only</SelectItem>
                                        <SelectItem value="High">High Priority</SelectItem>
                                        <SelectItem value="Pending">Pending Status</SelectItem>
                                        <SelectItem value="Resolved">Resolved</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}

                    {/* Content - Feed or Trends */}
                    {activeTab === 'feed' ? (
                        <div className="grid gap-4">
                            {filteredComplaints.length === 0 ? (
                                <div className="p-12 text-center text-slate-500 bg-slate-900/30 rounded-xl border border-dashed border-slate-800">
                                    No grievances found matching your criteria.
                                </div>
                            ) : (
                                filteredComplaints.map((complaint) => (
                                    <ComplaintCard key={complaint.id} complaint={complaint} />
                                ))
                            )}
                        </div>
                    ) : (
                        <TrendsChart complaints={complaints} />
                    )}

                </div>

                {/* Sidebar / AI Insights */}
                <div className="space-y-6">
                    {/* Impact Metrics Card */}
                    <ImpactMetricsComponent metrics={impactMetrics} />

                    <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-md">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
                                </span>
                                AI Daily Insights
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="p-3 bg-slate-950/50 rounded-lg border-l-4 border-cyan-500">
                                <p className="text-sm text-slate-300">High volume of <strong>Sanitation</strong> complaints reported in <strong>North District</strong> today.</p>
                            </div>
                            <div className="p-3 bg-slate-950/50 rounded-lg border-l-4 border-yellow-500">
                                <p className="text-sm text-slate-300">Emerging trend: <strong>Water contamination</strong> reports up by 15%.</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-md overflow-hidden">
                        <CardHeader>
                            <CardTitle className="text-lg">Priority Distribution</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[250px] w-full min-h-[200px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={[
                                        { name: 'Critical', value: criticalCount, color: '#ef4444' },
                                        { name: 'High', value: complaints.filter(c => c.urgency === 'High').length, color: '#f97316' },
                                        { name: 'Medium', value: complaints.filter(c => c.urgency === 'Medium').length, color: '#eab308' },
                                        { name: 'Low', value: complaints.filter(c => c.urgency === 'Low').length, color: '#22c55e' },
                                    ]}>
                                        <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                                            cursor={{ fill: '#1e293b' }}
                                        />
                                        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                            {
                                                [
                                                    { name: 'Critical', value: criticalCount, color: '#ef4444' },
                                                    { name: 'High', value: complaints.filter(c => c.urgency === 'High').length, color: '#f97316' },
                                                    { name: 'Medium', value: complaints.filter(c => c.urgency === 'Medium').length, color: '#eab308' },
                                                    { name: 'Low', value: complaints.filter(c => c.urgency === 'Low').length, color: '#22c55e' },
                                                ].map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))
                                            }
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
            <AdminChatbot complaints={complaints} />
            
            {/* Map View Modal */}
            {showMap && (
                <ComplaintsMap 
                    complaints={complaints} 
                    onClose={() => setShowMap(false)} 
                />
            )}
        </div >
    );
}

function ComplaintCard({ complaint }: { complaint: Complaint }) {
    const [isUpdating, setIsUpdating] = useState(false);
    const [currentStatus, setCurrentStatus] = useState(complaint.status);

    const handleStatusUpdate = async (newStatus: 'Pending' | 'In Progress' | 'Resolved') => {
        setIsUpdating(true);
        try {
            const result = await updateComplaintStatusAction(complaint.id, newStatus);
            if (result.success) {
                setCurrentStatus(newStatus);
                toast.success(result.message);
                // Refresh page to update metrics
                window.location.reload();
            } else {
                toast.error(result.message);
            }
        } catch (error) {
            toast.error('Failed to update status');
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <Card className="bg-slate-900/40 border-slate-800 hover:bg-slate-900/60 transition-colors group">
            <CardContent className="p-5 min-w-0">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-2 items-center">
                        <Badge variant="outline" className="border-slate-700 bg-slate-800 text-slate-300">
                            {complaint.category}
                        </Badge>
                        <span className="text-xs text-slate-500">{formatDate(complaint.createdAt)}</span>
                    </div>
                    <Badge className={`${complaint.urgency === 'Critical' ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' :
                        complaint.urgency === 'High' ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30' :
                            'bg-slate-800 text-slate-400'
                        }`}>
                        {complaint.urgency}
                    </Badge>
                </div>

                <h4 className="font-medium text-slate-200 mb-2 line-clamp-1 pr-4">{complaint.aiAnalysis?.summary || complaint.description.substring(0, 60)}</h4>

                {/* Status Badge */}
                <div className="mb-2">
                    <Badge 
                        variant="outline" 
                        className={`text-xs ${
                            currentStatus === 'Resolved' 
                                ? 'border-green-500/30 text-green-400 bg-green-950/20' 
                                : currentStatus === 'In Progress'
                                ? 'border-blue-500/30 text-blue-400 bg-blue-950/20'
                                : 'border-yellow-500/30 text-yellow-400 bg-yellow-950/20'
                        }`}
                    >
                        {currentStatus}
                    </Badge>
                </div>

                {/* Visual Evidence Badge */}
                {complaint.aiAnalysis?.image_verified !== undefined && (
                    <div className="mb-2 flex gap-2">
                        {complaint.aiAnalysis.image_verified ? (
                            <Badge variant="outline" className="text-xs border-green-500/30 text-green-400 bg-green-950/20">
                                <CheckCircle className="w-3 h-3 mr-1" /> Verified Image
                            </Badge>
                        ) : (
                            <Badge variant="outline" className="text-xs border-amber-500/30 text-amber-400 bg-amber-950/20">
                                <AlertTriangle className="w-3 h-3 mr-1" /> Unverified Image
                            </Badge>
                        )}
                    </div>
                )}

                {/* Main Description (Translated if available) */}
                <p className="text-slate-400 text-sm line-clamp-2 mb-2">
                    {complaint.aiAnalysis?.translated_description || complaint.description}
                </p>

                {/* Translation Indicator */}
                {complaint.aiAnalysis?.detected_language && complaint.aiAnalysis.detected_language !== 'English' && (
                    <div className="flex items-center gap-1.5 text-xs text-blue-400 mb-4 bg-blue-950/20 p-1.5 rounded w-fit">
                        <Globe className="w-3 h-3" />
                        <span>Translated from {complaint.aiAnalysis.detected_language}</span>
                    </div>
                )}

                {/* Admin Actions */}
                {currentStatus !== 'Resolved' && (
                    <div className="flex gap-2 mb-3">
                        {currentStatus === 'Pending' && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="text-xs border-blue-500/30 text-blue-400 hover:bg-blue-950/20"
                                onClick={() => handleStatusUpdate('In Progress')}
                                disabled={isUpdating}
                            >
                                {isUpdating ? 'Updating...' : 'Start Progress'}
                            </Button>
                        )}
                        <Button
                            size="sm"
                            className="text-xs bg-green-600 hover:bg-green-500"
                            onClick={() => handleStatusUpdate('Resolved')}
                            disabled={isUpdating}
                        >
                            {isUpdating ? 'Updating...' : 'Mark Resolved'}
                        </Button>
                    </div>
                )}

                <div className="flex justify-between items-center text-xs text-slate-500 border-t border-slate-800/50 pt-3 mt-auto">
                    <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {complaint.location || "No Location"}
                    </span>
                    <ViewDetailsDialog complaint={complaint} />
                </div>
            </CardContent>
        </Card>
    )
}

function ViewDetailsDialog({ complaint }: { complaint: Complaint }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <span className="text-cyan-600 group-hover:text-cyan-400 transition-colors cursor-pointer font-medium">View Details &rarr;</span>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-slate-900 border-slate-800 text-slate-100 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400">Grievance Details</DialogTitle>
                    <DialogDescription className="text-slate-400">
                        Complaint ID: {complaint.id}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    {/* Urgency Badge */}
                    <div className="flex justify-between items-center">
                        <Badge variant="outline" className="border-slate-700 bg-slate-800 text-slate-300">
                            {complaint.category}
                        </Badge>
                        <Badge className={`${complaint.urgency === 'Critical' ? 'bg-red-500/20 text-red-400' :
                            complaint.urgency === 'High' ? 'bg-orange-500/20 text-orange-400' :
                                'bg-slate-800 text-slate-400'
                            }`}>
                            {complaint.urgency}
                        </Badge>
                    </div>

                    <div className="space-y-1">
                        <h4 className="text-sm font-medium text-slate-300">Description</h4>
                        <p className="text-sm text-slate-400 bg-slate-950/50 p-3 rounded-md border border-slate-800/50">
                            {complaint.description}
                        </p>
                        {complaint.aiAnalysis?.detected_language && complaint.aiAnalysis.detected_language !== 'English' && (
                            <div className="mt-2 text-xs text-blue-400 flex gap-1 items-center">
                                <Globe className="w-3 h-3" /> Original language: {complaint.aiAnalysis.detected_language}
                            </div>
                        )}
                    </div>

                    {complaint.aiAnalysis && (
                        <div className="space-y-2 bg-slate-800/30 p-3 rounded-lg border border-slate-800">
                            <h4 className="text-sm font-semibold flex items-center gap-2 text-purple-400">
                                <Sparkles className="w-4 h-4" /> AI Analysis
                            </h4>
                            <p className="text-xs text-slate-300"><span className="font-medium text-slate-500">Summary:</span> {complaint.aiAnalysis.summary}</p>
                            <p className="text-xs text-slate-300"><span className="font-medium text-slate-500">Department:</span> {complaint.aiAnalysis.suggested_department}</p>
                            {complaint.aiAnalysis.image_verified !== undefined && (
                                <div className="mt-2 flex gap-2">
                                    {complaint.aiAnalysis.image_verified ? (
                                        <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400 bg-green-950/20">
                                            <CheckCircle className="w-3 h-3 mr-1" /> Verified Image
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400 bg-amber-950/20">
                                            <AlertTriangle className="w-3 h-3 mr-1" /> Unverified Image
                                        </Badge>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex justify-between text-xs text-slate-500 border-t border-slate-800 pt-2">
                        <span>Submitted on {formatDate(complaint.createdAt)}</span>
                        <span>{complaint.location || "No Location"}</span>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
import { Sparkles } from "lucide-react";

function StatsCard({ title, value, change, icon, alert }: any) {
    return (
        <Card className={`bg-slate-900/50 border-slate-800 backdrop-blur-sm ${alert ? 'border-red-500/30 bg-red-950/10' : ''}`}>
            <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                    <p className="text-sm font-medium text-slate-500 uppercase">{title}</p>
                    {icon}
                </div>
                <div className="flex items-baseline gap-2">
                    <h3 className="text-3xl font-bold text-white">{value}</h3>
                    {change && <span className="text-xs font-semibold text-green-400">{change}</span>}
                </div>
            </CardContent>
        </Card>
    )
}

function DistributionBar({ label, count, total, color }: any) {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-400">
                <span>{label}</span>
                <span>{count}</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: `${percentage}%` }} />
            </div>
        </div>
    )
}
