'use client';

import { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { analyzeComplaintAction, submitComplaintAction, detectDuplicateComplaints } from "../actions";
import { Loader2, Mic, Send, Sparkles, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { Camera, Image as ImageIcon, X } from 'lucide-react';
import Image from 'next/image';

export default function SubmitPage() {
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isListening, setIsListening] = useState(false);

    const [analysis, setAnalysis] = useState<any>(null);
    const [duplicateCheck, setDuplicateCheck] = useState<any>(null);
    const [image, setImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const router = useRouter();

    const onDrop = (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setImage(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        maxFiles: 1
    });

    const removeImage = () => {
        setImage(null);
        setImagePreview(null);
    };

    const recognitionRef = useRef<any>(null);

    const toggleListening = () => {
        if (isListening) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
            setIsListening(false);
            return;
        }

        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            // @ts-ignore
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;

            recognitionRef.current = recognition;
            setIsListening(true);

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setDescription((prev) => prev ? prev + " " + transcript : transcript);
                setIsListening(false);
                toast.success("Voice accepted");
            };

            recognition.onerror = (event: any) => {
                // Ignore 'aborted' as it happens when we stop manually
                if (event.error === 'aborted') {
                    setIsListening(false);
                    return;
                }

                console.error("Speech recognition error", event.error);
                setIsListening(false);

                if (event.error === 'not-allowed') {
                    toast.error("Microphone access denied. Please allow permissions.");
                } else if (event.error === 'no-speech') {
                    toast.error("No speech detected. Please try again.");
                } else {
                    toast.error("Voice input failed: " + event.error);
                }
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            try {
                recognition.start();
            } catch (err) {
                console.error("Recognition start error", err);
                setIsListening(false);
            }
        } else {
            toast.error("Voice input not supported in this browser. Try Chrome/Edge.");
        }
    };

    async function handleAnalyze() {
        if (!description.trim() && !image) {
            toast.error("Please enter a description or upload an image.");
            return;
        }

        setIsAnalyzing(true);
        try {
            let imageBase64 = null;
            if (image) {
                const reader = new FileReader();
                reader.readAsDataURL(image);
                await new Promise((resolve) => {
                    reader.onload = () => {
                        imageBase64 = reader.result as string;
                        resolve(null);
                    };
                });
            }

            // AI Analysis
            const result = await analyzeComplaintAction(description, imageBase64);
            setAnalysis(result);

            // Check for duplicates
            const duplicates = await detectDuplicateComplaints(description, result.category);
            setDuplicateCheck(duplicates);

            if (duplicates.isDuplicate) {
                toast.warning(`Found ${duplicates.similarComplaints.length} similar complaint(s)`);
            } else {
                toast.success("AI Analysis Complete - No duplicates found");
            }
        } catch (error) {
            toast.error("Analysis failed. Please try again.");
        } finally {
            setIsAnalyzing(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setIsSubmitting(true);

        const formData = new FormData();
        formData.append('description', description);
        formData.append('location', location);
        // Pass analysis data if available, or let server re-analyze
        if (analysis) {
            formData.append('analysisData', JSON.stringify(analysis));
        }

        try {
            const result = await submitComplaintAction(null, formData);
            if (result.success) {
                toast.success("Complaint Submitted Successfully!");
                router.push('/dashboard');
            } else {
                toast.error(result.message);
            }
        } catch (error) {
            toast.error("Submission failed.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-6 flex items-center justify-center">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-2">
                        File a Grievance
                    </h1>
                    <p className="text-slate-400">Describe your issue and let our AI handle the rest.</p>
                </div>

                <div className="grid gap-6">
                    <Card className="bg-slate-900/50 border-slate-800 backdrop-blur-md">
                        <CardContent className="pt-6 space-y-4">
                            <div className="space-y-2">
                                <Label className="text-slate-300">Detailed Description</Label>
                                <div className="relative">
                                    <Textarea
                                        placeholder="E.g., Large pothole on 5th Avenue causing traffic congestion..."
                                        className="min-h-[150px] bg-slate-950/50 border-slate-700 focus:border-cyan-500 text-slate-100 resize-none pr-12"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className={`absolute bottom-2 right-2 flex items-center justify-center rounded-full h-9 w-9 shadow-sm z-10 transition-colors duration-200 ${isListening ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20 ring-1 ring-red-500' : 'bg-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                                        title={isListening ? "Listening..." : "Start Voice Input"}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            toggleListening();
                                        }}
                                    >
                                        <Mic className={`w-5 h-5 ${isListening ? 'animate-pulse' : ''}`} />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-slate-300">Location (Optional)</Label>
                                <Input
                                    placeholder="Enter location or address"
                                    className="bg-slate-950/50 border-slate-700 focus:border-cyan-500 text-slate-100"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-slate-300">Evidence (Optional)</Label>
                                {imagePreview ? (
                                    <div className="relative w-full h-48 rounded-lg overflow-hidden border border-slate-700 group">
                                        <Image src={imagePreview} alt="Evidence" fill className="object-cover" />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Button variant="destructive" size="sm" onClick={removeImage}>
                                                <X className="w-4 h-4 mr-2" /> Remove Image
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div {...getRootProps()} className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${isDragActive ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-800 hover:border-slate-700 bg-slate-950/30'}`}>
                                        <input {...getInputProps()} />
                                        <ImageIcon className="w-8 h-8 mx-auto text-slate-500 mb-2" />
                                        <p className="text-sm text-slate-400">Drag & drop an image here, or click to select</p>
                                        <p className="text-xs text-slate-600 mt-1">Supports JPG, PNG (Max 5MB)</p>
                                    </div>
                                )}
                            </div>

                            <div className="pt-2 flex justify-end">
                                <Button
                                    onClick={handleAnalyze}
                                    disabled={isAnalyzing || (!description && !image)}
                                    className="bg-purple-600 hover:bg-purple-500 text-white"
                                >
                                    {isAnalyzing ? (
                                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                                    ) : (
                                        <><Sparkles className="mr-2 h-4 w-4" /> Analyze with AI</>
                                    )}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Analysis Result Card */}
                    {analysis && (
                        <Card className="bg-slate-900/50 border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.1)] animate-in fade-in slide-in-from-bottom-4">
                            <CardHeader className="pb-3 border-b border-slate-800/60">
                                <CardTitle className="text-lg font-medium text-cyan-400 flex items-center gap-2">
                                    <Sparkles className="w-5 h-5" /> AI Analysis Report
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Category</p>
                                    <Badge variant="outline" className="border-cyan-500/50 text-cyan-300 bg-cyan-950/30 px-3 py-1 text-sm">
                                        {analysis.category}
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Urgency</p>
                                    <Badge className={`px-3 py-1 text-sm ${analysis.urgency === 'Critical' ? 'bg-red-500 hover:bg-red-600' :
                                        analysis.urgency === 'High' ? 'bg-orange-500 hover:bg-orange-600' :
                                            analysis.urgency === 'Medium' ? 'bg-yellow-500 hover:bg-yellow-600' :
                                                'bg-green-500 hover:bg-green-600'
                                        }`}>
                                        {analysis.urgency}
                                    </Badge>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">AI Summary</p>
                                    <p className="text-slate-300 text-sm leading-relaxed">{analysis.summary}</p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Suggested Department</p>
                                    <p className="text-slate-300 text-sm">{analysis.suggested_department}</p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Duplicate Warning Card */}
                    {duplicateCheck?.isDuplicate && (
                        <Card className="bg-amber-900/20 border-amber-500/30 shadow-[0_0_30px_rgba(251,191,36,0.1)] animate-in fade-in slide-in-from-bottom-4">
                            <CardHeader className="pb-3 border-b border-amber-800/60">
                                <CardTitle className="text-lg font-medium text-amber-400 flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5" /> Similar Complaints Found
                                </CardTitle>
                                <CardDescription className="text-amber-200/70">
                                    We found {duplicateCheck.similarComplaints.length} similar complaint(s). Consider checking if your issue is already reported.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-3">
                                {duplicateCheck.similarComplaints.map((similar: any, idx: number) => (
                                    <div key={idx} className="p-3 bg-slate-950/50 rounded-lg border border-amber-800/30">
                                        <div className="flex justify-between items-start mb-2">
                                            <Badge variant="outline" className="text-xs border-amber-500/50 text-amber-300">
                                                {Math.round(similar.similarity * 100)}% Match
                                            </Badge>
                                            <span className="text-xs text-slate-500">ID: {similar.id}</span>
                                        </div>
                                        <p className="text-sm text-slate-300 line-clamp-2">{similar.description || similar.reason}</p>
                                    </div>
                                ))}
                                <p className="text-xs text-amber-200/60 italic">
                                    💡 Submitting anyway? Your complaint will be marked as a potential duplicate for review.
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {/* Submit Button */}
                    <Button
                        onClick={handleSubmit}
                        className="w-full text-lg h-14 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-900/20"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Grievance'} <Send className="ml-2 w-5 h-5" />
                    </Button>

                </div>
            </div>
        </div>
    );
}
