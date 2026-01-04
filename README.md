# 🏙️ CitizenVoice AI - Next-Gen Grievance Redressal

![Status](https://img.shields.io/badge/Status-Hackathon_Ready-success?style=for-the-badge)
![Tech](https://img.shields.io/badge/Stack-Next.js_16_%7C_Tailwind_%7C_Prisma_%7C_Google_Gemini-blue?style=for-the-badge)

**CitizenVoice AI** is an intelligent government grievance redressal platform designed to bridge the gap between citizens and authorities. It uses **Google Gemini 2.5 Flash** for real-time complaint analysis, image verification, and multilingual translation.

---

## 🌟 Key Features

### 🚀 For Citizens
-   **Smart Submission Form**: 
    -   **🗣️ Voice-to-Text**: Speak your complaint directly using Web Speech API.
    -   **📸 Image Evidence**: Drag & drop photos. The AI **verifies** if the image matches your description (e.g., flags mismatched uploads).
    -   **⚡ Instant Triage**: AI instantly categorizes the issue (e.g., "Sanitation", "Infrastructure") and assigns an urgency level ("Critical", "High").

### 👮 For Officials
-   **Command Center Dashboard**:
    -   **📊 Real-time Analytics**: Interactive charts showing priority distribution and trends.
    -   **🌍 Auto-Translation**: Complaints filed in any language (Hindi, Spanish, etc.) are **automatically translated to English** for officials, while preserving the original text.
    -   **🤖 Admin AI Assistant**: A floating chatbot powered by RAG-lite. Ask specific questions like *"Summarize the critical sanitation issues today"* or *"What is the trend in North District?"*.
    -   **🔍 Detailed View**: Modal dialogs with full complaint history and AI insights.

---

## 🛠️ Tech Stack

-   **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Shadcn UI](https://ui.shadcn.com/)
-   **AI & ML**: [Google Generative AI SDK](https://ai.google.dev/) (Gemini 2.5 Flash)
-   **Charts**: [Recharts](https://recharts.org/)
-   **Icons**: [Lucide React](https://lucide.dev/)
-   **Deployment**: Vercel Ready

---

## 🏃‍♂️ Getting Started

### Prerequisites
-   Node.js 18+
-   A Google Gemini API Key

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/citizen-voice-ai.git
    cd citizen-voice-ai
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Environment Setup**
    Create a `.env` file in the root:
    ```env
    gemini_api_key=YOUR_GEMINI_API_KEY_HERE
    ```

4.  **Run Development Server**
    ```bash
    npm run dev
    ```

5.  **Open in Browser**
    Visit [http://localhost:3000](http://localhost:3000)

---

## 📸 Screenshots & Usage

### 1. Landing Page
A modern, glassmorphism-inspired entry point.

### 2. Smart Submission (`/submit`)
-   Type or **Speak** your complaint.
-   Upload an image.
-   Click **Analyze with AI** to see immediate feedback before submitting.

### 3. Admin Dashboard (`/dashboard`)
-   View high-level stats.
-   Filter by `Critical` or `Pending`.
-   Chat with the **Admin AI** (bottom-right icon) for insights.

---

## 🏗️ Project Structure

-   `src/app/actions.ts`: **Server Actions** handling AI logic (Multimodal analysis, Chatbot RAG).
-   `src/app/submit`: Client-side form with Drag-n-Drop & Voice logic.
-   `src/components/admin-chatbot.tsx`: The AI assistant component.
-   `src/lib/db.ts`: Mock database (JSON-based) for demonstration.

---

## 🤝 Contributing

This project was built for a Hackathon. Fork it, improve the AI prompts, or connect a real database (PostgreSQL/MongoDB) to take it to production!

---

*Built with ❤️ by Team Horizon*
