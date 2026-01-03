'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { saveComplaint, getComplaints as getDbComplaints, Complaint } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function analyzeComplaintAction(description: string) {
    if (!process.env.GEMINI_API_KEY) {
        console.warn("GEMINI_API_KEY not found. Using mock response.");
        // Mock response for testing without key
        return {
            category: "General",
            urgency: "Medium",
            summary: description.substring(0, 50) + "...",
            sentiment_score: 0.5,
            suggested_department: "General Administration"
        };
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const prompt = `
      Analyze the following citizen grievance complaint.
      Return a JSON object with these fields:
      - category: The classification of the issue (e.g., Sanitation, Infrastructure, Utilities, Public Safety, Health).
      - urgency: One of "Critical", "High", "Medium", "Low". based on safety risks or immediate impact.
      - summary: A concise 1-sentence summary of the issue.
      - suggested_department: The government department likely responsible.
      - sentiment_score: A number between 0 (very negative) to 1 (positive/neutral).

      Complaint: "${description}"
      
      Output ONLY raw JSON.
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean up markdown code blocks if present
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(cleanedText);
    } catch (error) {
        console.error("AI Analysis failed:", error);
        return {
            category: "Uncategorized",
            urgency: "Medium",
            summary: "Analysis failed",
            suggested_department: "Support"
        };
    }
}

export async function submitComplaintAction(prevState: any, formData: FormData) {
    const description = formData.get('description') as string;
    const location = formData.get('location') as string;
    const category = formData.get('category') as string; // User might override

    if (!description) return { message: "Description is required", success: false };

    // Re-run analysis or trust client? Trust client for now but verified by AI typically.
    // For this flow, we assume the client passed the finalized category/urgency or we re-analyze.
    // Let's re-analyze if category is missing.

    let analysis = null;
    /* 
       Ideally we pass the analysis from the client state, 
       but FormData doesn't carry objects easily without hidden fields.
       We'll do a quick analysis if needed or just use defaults.
    */

    // For hackathon speed, let's re-analyze if we want strong consistency, 
    // or accept hidden fields. I'll read hidden fields.
    const hiddenAnalysis = formData.get('analysisData') as string;
    if (hiddenAnalysis) {
        try {
            analysis = JSON.parse(hiddenAnalysis);
        } catch (e) { }
    }

    if (!analysis) {
        analysis = await analyzeComplaintAction(description);
    }

    const newComplaint: Complaint = {
        id: Date.now().toString(),
        description,
        location,
        category: analysis.category || category || "General",
        urgency: analysis.urgency || "Medium",
        status: 'Pending',
        createdAt: new Date().toISOString(),
        aiAnalysis: analysis
    };

    saveComplaint(newComplaint);
    revalidatePath('/dashboard');

    return { message: "Complaint submitted successfully!", success: true };
}

export async function getComplaintsAction() {
    return getDbComplaints();
}
