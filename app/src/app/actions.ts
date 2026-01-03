'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { saveComplaint, getComplaints as getDbComplaints, Complaint } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function analyzeComplaintAction(description: string, imageBase64?: string | null) {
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
        // Using gemini-2.5-flash as verified from available models list
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const prompt = `
      Analyze the following citizen grievance complaint.
      ${imageBase64 ? "An image has been provided as evidence. Verify if the image matches the description." : ""}
      Return a JSON object with these fields:
      - category: The classification of the issue (e.g., Sanitation, Infrastructure, Utilities, Public Safety, Health).
      - urgency: One of "Critical", "High", "Medium", "Low". based on safety risks or immediate impact.
      - summary: A concise 1-sentence summary of the issue. ${imageBase64 ? "Mention visual details from the image." : ""}
      - suggested_department: The government department likely responsible.
      - sentiment_score: A number between 0 (very negative) to 1 (positive/neutral).
      - image_verified: boolean (true if image matches description, false otherwise). ${imageBase64 ? "" : "Return null if no image."}
      - detected_language: String (e.g., "English", "Hindi", "Spanish").
      - translated_description: String (The English translation of the complaint. If already in English, return the original).

      Complaint: "${description}"
      
      Output ONLY raw JSON.
    `;

        let result;
        if (imageBase64) {
            const imagePart = {
                inlineData: {
                    data: imageBase64.split(',')[1],
                    mimeType: "image/jpeg"
                }
            };
            result = await model.generateContent([prompt, imagePart]);
        } else {
            result = await model.generateContent(prompt);
        }
        const response = await result.response;
        const text = response.text();

        // Clean up markdown code blocks if present
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(cleanedText);
    } catch (error: any) {
        console.error("AI Analysis failed. Detailed Error:", error);

        // DEBUG: List available models to find the correct name
        try {
            console.log("Attempting to list available models...");
            if (process.env.GEMINI_API_KEY) {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
                const models = await response.json();
                if (models.models) {
                    console.log("AVAILABLE MODELS:", models.models.map((m: any) => m.name));
                } else {
                    console.log("Could not list models. Response:", models);
                }
            } else {
                console.log("GEMINI_API_KEY not set, cannot list models.");
            }
        } catch (listError) {
            console.error("Failed to list models:", listError);
        }

        // Fallback to basic keyword analysis if AI fails
        const lowerDesc = description.toLowerCase();
        let category = "General";
        let urgency = "Medium";

        if (lowerDesc.includes("pothole") || lowerDesc.includes("road")) category = "Infrastructure";
        if (lowerDesc.includes("garbage") || lowerDesc.includes("trash")) category = "Sanitation";
        if (lowerDesc.includes("water") || lowerDesc.includes("leak")) category = "Utilities";
        if (lowerDesc.includes("theft") || lowerDesc.includes("police")) category = "Public Safety";

        if (lowerDesc.includes("danger") || lowerDesc.includes("accident") || lowerDesc.includes("immediate")) urgency = "Critical";
        if (lowerDesc.includes("urgent") || lowerDesc.includes("important")) urgency = "High";

        return {
            category,
            urgency,
            summary: "AI unavailable: " + description.substring(0, 40) + "...",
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

export async function chatWithAdminAI(query: string, contextComplaints: Complaint[]) {
    if (!process.env.GEMINI_API_KEY) {
        return "I am in mock mode. Please add an API key to chat with real data.";
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Prepare context (RAG-lite)
        const total = contextComplaints.length;
        const critical = contextComplaints.filter(c => c.urgency === 'Critical').length;
        const pending = contextComplaints.filter(c => c.status === 'Pending').length;
        const categories = [...new Set(contextComplaints.map(c => c.category))].join(', ');

        // Summarize recent issues
        const recentIssues = contextComplaints.slice(0, 5).map(c =>
            `- [${c.urgency}] ${c.category}: ${c.description.substring(0, 50)}...`
        ).join('\n');

        const prompt = `
            You are an intelligent AI Assistant for the "Grievance Redressal Command Center". 
            Your users are Government Officials and Administrators who use this dashboard to monitor and resolve citizen complaints.
            Your goal is to provide actionable insights, summary statistics, and answers based on the grievance data.

            Current Dashboard Data:
            - Total Complaints: ${total}
            - Critical Issues: ${critical}
            - Pending: ${pending}
            - Categories Active: ${categories}
            
            Recent Complaints (Context):
            ${recentIssues}

            User Query: "${query}"

            Answer the user's question based on this data. 
            - If asked "who are you" or "who uses you", explain that you are an AI assistant designed for government officials to streamline grievance redressal.
            - Be professional, concise, and helpful. 
            - If the answer isn't in the data, say you don't have that exact info but can help with general dashboard queries.
        `;

        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("Chat error:", error);
        return "Sorry, I encountered an error analyzing the data.";
    }
}
