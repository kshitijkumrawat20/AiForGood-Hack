'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from "lucide-react";
import { Complaint } from '@/lib/db';

interface ComplaintsMapProps {
  complaints: Complaint[];
  onClose: () => void;
}

// Dynamically import the actual map component with no SSR
const MapComponent = dynamic<ComplaintsMapProps>(
  () => import('./complaints-map-client'),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mx-auto mb-4" />
          <p className="text-slate-300">Loading map...</p>
        </div>
      </div>
    ),
  }
);

export function ComplaintsMap({ complaints, onClose }: ComplaintsMapProps) {
  return <MapComponent complaints={complaints} onClose={onClose} />;
}
