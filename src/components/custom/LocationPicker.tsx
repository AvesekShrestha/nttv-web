import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon from "@/assets/marker.jpeg";
import type { TicketLocationDTO } from "@/types/ticket.type";

interface LocationPickerProps {
  location: TicketLocationDTO | null;
  onLocationChange: (location: TicketLocationDTO) => void;
}

const FALLBACK_CENTER: [number, number] = [27.7172, 85.324];

function isValidLatLng(loc: TicketLocationDTO | null): loc is TicketLocationDTO {
  return (
    loc !== null &&
    typeof loc.latitude === "number" &&
    typeof loc.longitude === "number" &&
    Number.isFinite(loc.latitude) &&
    Number.isFinite(loc.longitude)
  );
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);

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
  icon,
}: {
  location: TicketLocationDTO;
  onLocationChange: (location: TicketLocationDTO) => void;
  icon: L.Icon;
}) {
  const handleDragEnd = (event: L.DragEndEvent) => {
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
      icon={icon}
      draggable
      eventHandlers={{
        dragend: handleDragEnd,
      }}
    />
  );
}

export function LocationPicker({
  location,
  onLocationChange,
}: LocationPickerProps) {
  const [userCenter, setUserCenter] = useState<[number, number] | null>(null);

  const customIcon = useMemo(
    () =>
      L.icon({
        iconUrl: markerIcon,
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40],
        className: "custom-location-marker",
      }),
    []
  );

  useEffect(() => {
    if (!("geolocation" in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: [number, number] = [
          position.coords.latitude,
          position.coords.longitude,
        ];
        setUserCenter(coords);
      },
      () => {
        // Permission denied or unavailable; keep fallback center
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, []);

  const validLocation = isValidLatLng(location) ? location : null;
  const activeCenter: [number, number] = validLocation
    ? [validLocation.latitude, validLocation.longitude]
    : userCenter ?? FALLBACK_CENTER;

  return (
    <div className="relative h-57.5 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <MapContainer
        center={activeCenter}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterMap center={activeCenter} />
        <MapClickHandler onLocationChange={onLocationChange} />

        {validLocation && (
          <LocationMarker
            location={validLocation}
            onLocationChange={onLocationChange}
            icon={customIcon}
          />
        )}
      </MapContainer>

      {!validLocation && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-1000 -translate-x-1/2">
          <span className="whitespace-nowrap rounded-full bg-white/95 px-3 py-1.5 text-[10px] text-slate-600 shadow-md dark:bg-slate-900/95 dark:text-slate-300">
            Click anywhere to select a location
          </span>
        </div>
      )}
    </div>
  );
}

export default LocationPicker;

