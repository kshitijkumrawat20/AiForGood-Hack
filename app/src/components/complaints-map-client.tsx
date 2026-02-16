'use client';

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, X, Navigation, Loader2 } from "lucide-react";
import { Complaint } from '@/lib/db';

// Utility function for consistent date formatting
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear();
  return `${month}/${day}/${year}`;
}

// Fallback coordinates for major Indian cities
const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'bengaluru': { lat: 12.9716, lng: 77.5946 },
  'mumbai': { lat: 19.0760, lng: 72.8777 },
  'delhi': { lat: 28.7041, lng: 77.1025 },
  'hyderabad': { lat: 17.3850, lng: 78.4867 },
  'chennai': { lat: 13.0827, lng: 80.2707 },
  'kolkata': { lat: 22.5726, lng: 88.3639 },
  'pune': { lat: 18.5204, lng: 73.8567 },
  'ahmedabad': { lat: 23.0225, lng: 72.5714 },
  'jaipur': { lat: 26.9124, lng: 75.7873 },
  'indore': { lat: 22.7196, lng: 75.8577 },
  'lucknow': { lat: 26.8467, lng: 80.9462 },
  'kanpur': { lat: 26.4499, lng: 80.3319 },
  'nagpur': { lat: 21.1458, lng: 79.0882 },
  'patna': { lat: 25.5941, lng: 85.1376 },
  'bhopal': { lat: 23.2599, lng: 77.4126 },
  'ludhiana': { lat: 30.9010, lng: 75.8573 },
  'agra': { lat: 27.1767, lng: 78.0081 },
  'vadodara': { lat: 22.3072, lng: 73.1812 },
  'rajkot': { lat: 22.3039, lng: 70.8022 }
};

// Calculate Levenshtein distance for fuzzy matching
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Try to match city name from location string with fuzzy matching
function getCityCoordinates(location: string): { lat: number; lng: number } | null {
  const lowerLocation = location.toLowerCase();
  
  // Split location into words to extract potential city names
  const words = lowerLocation.split(/[\s,]+/).filter(w => w.length > 2);
  
  // First pass: exact substring match
  for (const [city, coords] of Object.entries(cityCoordinates)) {
    if (lowerLocation.includes(city)) {
      console.log(`✅ Exact match: "${location}" → ${city}`);
      return coords;
    }
  }
  
  // Second pass: fuzzy match each word against city names
  for (const word of words) {
    for (const [city, coords] of Object.entries(cityCoordinates)) {
      const distance = levenshteinDistance(word, city);
      const threshold = Math.max(2, Math.floor(city.length * 0.3)); // Allow 30% difference
      
      if (distance <= threshold) {
        console.log(`✅ Fuzzy match: "${word}" → ${city} (distance: ${distance})`);
        return coords;
      }
    }
  }
  
  return null;
}

interface ComplaintsMapProps {
  complaints: Complaint[];
  onClose: () => void;
}

interface GeocodedComplaint extends Complaint {
  lat: number;
  lng: number;
}

// Custom marker icons
const createCustomIcon = (color: string) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const getMarkerColor = (urgency: string) => {
  switch (urgency) {
    case 'Critical': return '#ef4444';
    case 'High': return '#f97316';
    case 'Medium': return '#eab308';
    default: return '#22c55e';
  }
};

// Component to fit map bounds to markers
function FitBounds({ complaints }: { complaints: GeocodedComplaint[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (complaints.length > 0) {
      const bounds = L.latLngBounds(
        complaints.map(c => [c.lat, c.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [complaints, map]);
  
  return null;
}

export default function ComplaintsMapClient({ complaints, onClose }: ComplaintsMapProps) {
  const [geocodedComplaints, setGeocodedComplaints] = useState<GeocodedComplaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filter complaints with valid locations
  const complaintsWithLocation = complaints.filter(c => c.location && c.location.trim() !== '');

  useEffect(() => {
    // Geocode all complaints with locations
    const geocodeComplaints = async () => {
      setIsLoading(true);
      const geocoded: GeocodedComplaint[] = [];

      for (const complaint of complaintsWithLocation) {
        try {
          // First, try fallback coordinates for known cities
          const fallbackCoords = getCityCoordinates(complaint.location || '');
          
          if (fallbackCoords) {
            geocoded.push({
              ...complaint,
              lat: fallbackCoords.lat,
              lng: fallbackCoords.lng,
            });
            continue; // Skip API call if we have fallback
          }

          // If no fallback, try Nominatim API
          const searchQuery = complaint.location?.includes('India') 
            ? complaint.location 
            : `${complaint.location}, India`;
          
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=in`,
            {
              headers: {
                'User-Agent': 'CitizenVoice-Hackathon-App'
              }
            }
          );
          
          const data = await response.json();
          
          if (data && data.length > 0) {
            geocoded.push({
              ...complaint,
              lat: parseFloat(data[0].lat),
              lng: parseFloat(data[0].lon),
            });
            console.log(`✅ Geocoded via API: ${complaint.location} → ${data[0].display_name}`);
          } else {
            console.warn(`❌ Could not geocode: ${complaint.location}`);
          }
          
          // Rate limiting: wait 1 second between requests (Nominatim requirement)
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`Failed to geocode location: ${complaint.location}`, error);
        }
      }

      setGeocodedComplaints(geocoded);
      setIsLoading(false);
    };

    if (complaintsWithLocation.length > 0) {
      geocodeComplaints();
    } else {
      setIsLoading(false);
    }
  }, [complaintsWithLocation.length]);

  // Default center (India)
  const defaultCenter: [number, number] = [20.5937, 78.9629];
  const defaultZoom = 5;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="bg-slate-900/80 border-b border-slate-800 p-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <MapPin className="text-cyan-400" />
              Interactive Complaints Map
            </h2>
            <p className="text-sm text-slate-400">
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Geocoding {complaintsWithLocation.length} complaints...
                </span>
              ) : (
                <>
                  {geocodedComplaints.length} of {complaintsWithLocation.length} complaints mapped
                  {complaintsWithLocation.length > geocodedComplaints.length && (
                    <span className="text-amber-400 ml-2">
                      ({complaintsWithLocation.length - geocodedComplaints.length} failed to geocode)
                    </span>
                  )}
                </>
              )}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative">
          <MapContainer
            center={defaultCenter}
            zoom={defaultZoom}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {geocodedComplaints.map((complaint) => (
              <Marker
                key={complaint.id}
                position={[complaint.lat, complaint.lng]}
                icon={createCustomIcon(getMarkerColor(complaint.urgency))}
                eventHandlers={{
                  click: () => setSelectedComplaint(complaint),
                }}
              >
                <Popup>
                  <div className="p-2">
                    <div className="flex gap-2 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {complaint.category}
                      </Badge>
                      <Badge className="text-xs" style={{ 
                        backgroundColor: getMarkerColor(complaint.urgency) + '33',
                        color: getMarkerColor(complaint.urgency),
                        border: `1px solid ${getMarkerColor(complaint.urgency)}`
                      }}>
                        {complaint.urgency}
                      </Badge>
                    </div>
                    <p className="text-sm mb-1">
                      {complaint.aiAnalysis?.summary || complaint.description.substring(0, 100)}
                    </p>
                    <p className="text-xs text-slate-600">
                      📍 {complaint.location}
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
            
            {geocodedComplaints.length > 0 && <FitBounds complaints={geocodedComplaints} />}
          </MapContainer>

          {/* Legend */}
          <Card className="absolute top-4 left-4 bg-slate-900/90 border-slate-800 backdrop-blur-md z-[1000]">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Urgency Legend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500"></div>
                <span className="text-xs text-slate-300">Critical</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-orange-500"></div>
                <span className="text-xs text-slate-300">High</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                <span className="text-xs text-slate-300">Medium</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                <span className="text-xs text-slate-300">Low</span>
              </div>
            </CardContent>
          </Card>

          {/* Selected Complaint Details */}
          {selectedComplaint && (
            <Card className="absolute bottom-4 left-4 right-4 md:right-auto md:w-96 bg-slate-900/95 border-slate-800 backdrop-blur-md z-[1000]">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex gap-2">
                    <Badge variant="outline" className="border-slate-700 bg-slate-800 text-slate-300">
                      {selectedComplaint.category}
                    </Badge>
                    <Badge className={`${
                      selectedComplaint.urgency === 'Critical' ? 'bg-red-500/20 text-red-400' :
                      selectedComplaint.urgency === 'High' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {selectedComplaint.urgency}
                    </Badge>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6"
                    onClick={() => setSelectedComplaint(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-300 mb-2">
                  {selectedComplaint.aiAnalysis?.summary || selectedComplaint.description}
                </p>
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Navigation className="w-3 h-3" />
                  {selectedComplaint.location}
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  Submitted: {formatDate(selectedComplaint.createdAt)}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
