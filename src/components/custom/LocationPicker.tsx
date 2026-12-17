import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

import { cn } from "@/lib/utils";
import type { TicketLocationDTO } from "@/types/ticket.type";

// ==================== CONSTANTS ====================

const DEFAULT_MAP_CENTER: [number, number] = [27.7172, 85.324];

// Inline SVG pin — no external PNG/SVG files needed, inherits --primary theme color
const MAP_PIN_ICON = L.divIcon({
  className: "nttv-map-pin",
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="32" height="40" class="text-primary drop-shadow-md">
      <path fill="currentColor" d="M16 2C9.373 2 4 7.373 4 14c0 8.5 12 23 12 23s12-14.5 12-23c0-6.627-5.373-12-12-12z"/>
      <circle cx="16" cy="14" r="4.5" fill="white"/>
    </svg>
  `,
  iconSize: [32, 40],
  iconAnchor: [16, 37],
});

// ==================== TYPES ====================

interface LocationPickerProps {
  location: TicketLocationDTO | null;
  onLocationChange: (location: TicketLocationDTO) => void;
  className?: string;
}

// ==================== INTERNAL HELPERS ====================

function MapResizer() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    // Extra pass after initial flex/grid layout settles
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [map]);

  return null;
}

function MapClickHandler({
  onLocationChange,
}: {
  onLocationChange: (location: TicketLocationDTO) => void;
}) {
  useMapEvents({
    click(event) {
      onLocationChange({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
}

function LocationMarker({
  location,
  onLocationChange,
}: {
  location: TicketLocationDTO;
  onLocationChange: (location: TicketLocationDTO) => void;
}) {
  const handleDragEnd = (event: L.LeafletEvent) => {
    const marker = event.target as L.Marker;
    const position = marker.getLatLng();
    onLocationChange({
      latitude: position.lat,
      longitude: position.lng,
    });
  };

  return (
    <Marker
      icon={MAP_PIN_ICON}
      position={[location.latitude, location.longitude]}
      draggable
      eventHandlers={{ dragend: handleDragEnd }}
    />
  );
}

// ==================== MAIN COMPONENT ====================

export function LocationPicker({
  location,
  onLocationChange,
  className,
}: LocationPickerProps) {
  return (
    <div
      className={cn(
        "relative w-full h-[320px] rounded-xl overflow-hidden border border-border isolate z-0",
        className,
      )}
    >
      <MapContainer
        center={
          location
            ? [location.latitude, location.longitude]
            : DEFAULT_MAP_CENTER
        }
        zoom={13}
        scrollWheelZoom
        className="w-full h-full"
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapResizer />
        <MapClickHandler onLocationChange={onLocationChange} />

        {location && (
          <LocationMarker
            location={location}
            onLocationChange={onLocationChange}
          />
        )}
      </MapContainer>

      {!location && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[400] pointer-events-none">
          <span className="bg-card/95 text-muted-foreground text-xs px-3 py-1.5 rounded-full shadow-sm border border-border whitespace-nowrap">
            Click on the map to drop a pin
          </span>
        </div>
      )}
    </div>
  );
}

export default LocationPicker;
