import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, Zap, Activity } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white overflow-hidden relative selection:bg-cyan-500/30">

      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-cyan-500/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-purple-500/20 rounded-full blur-[120px]" />
      </div>

      <div className="container mx-auto px-6 py-24 relative z-10 flex flex-col items-center justify-center min-h-[80vh] text-center">

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/50 border border-slate-800 backdrop-blur-md mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="text-slate-300 text-sm font-medium">AI-Powered Governance Live</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 bg-gradient-to-br from-white via-slate-200 to-slate-500 bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
          Citizen Grievances,<br />
          <span className="text-cyan-400">Solved at Speed.</span>
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          Report issues in seconds. Our AI categorizes, prioritizes, and routes your complaints to the right department instantly.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
          <Link href="/submit">
            <Button size="lg" className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 h-12 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.5)] transition-all hover:scale-105">
              File a Complaint
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline" size="lg" className="border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-300 h-12 rounded-full backdrop-blur-md px-8">
              Official Dashboard
            </Button>
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 w-full max-w-5xl animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500">
          <FeatureCard
            icon={<Zap className="w-6 h-6 text-yellow-400" />}
            title="Instant Analysis"
            desc="Gemini AI instantly reads and understands your complaint."
          />
          <FeatureCard
            icon={<ShieldCheck className="w-6 h-6 text-green-400" />}
            title="Smart Prioritization"
            desc="Critical issues are flagged and escalated automatically."
          />
          <FeatureCard
            icon={<Activity className="w-6 h-6 text-purple-400" />}
            title="Transparent Tracking"
            desc="Track real-time status updates on a public dashboard."
          />
        </div>
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/60 backdrop-blur-sm hover:bg-slate-800/60 transition-colors text-left group">
      <div className="mb-4 p-3 bg-slate-950 rounded-xl inline-block border border-slate-800 group-hover:border-slate-700 transition-colors">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-slate-400 leading-relaxed">{desc}</p>
    </div>
  )
}
