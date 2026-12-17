import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import type { TicketLocationDTO } from "@/types/ticket.type";

// ==================== LEAFLET CONFIG ====================

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// ==================== TYPES ====================

interface LocationPickerProps {
  location: TicketLocationDTO | null;
  onLocationChange: (location: TicketLocationDTO) => void;
}

// ==================== CONSTANTS ====================

const DEFAULT_MAP_CENTER: [number, number] = [
  27.7172,
  85.324,
];

// ==================== MAP EVENTS ====================

interface MapClickHandlerProps {
  onLocationChange: (location: TicketLocationDTO) => void;
}

function MapClickHandler({
  onLocationChange,
}: MapClickHandlerProps) {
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

// ==================== MARKER ====================

interface LocationMarkerProps {
  location: TicketLocationDTO;
  onLocationChange: (location: TicketLocationDTO) => void;
}

function LocationMarker({
  location,
  onLocationChange,
}: LocationMarkerProps) {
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
      position={[location.latitude, location.longitude]}
      draggable
      eventHandlers={{
        dragend: handleDragEnd,
      }}
    />
  );
}

// ==================== MAIN COMPONENT ====================

export function LocationPicker({
  location,
  onLocationChange,
}: LocationPickerProps) {
  return (
    <div className="relative w-full h-[230px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0">
      <MapContainer
        center={
          location
            ? [location.latitude, location.longitude]
            : DEFAULT_MAP_CENTER
        }
        zoom={13}
        scrollWheelZoom
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler
          onLocationChange={onLocationChange}
        />

        {location && (
          <LocationMarker
            location={location}
            onLocationChange={onLocationChange}
          />
        )}
      </MapContainer>

      {!location && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
          <span className="bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 text-[10px] px-3 py-1.5 rounded-full shadow-md whitespace-nowrap">
            Click anywhere to select a location
          </span>
        </div>
      )}
    </div>
  );
}

export default LocationPicker;
