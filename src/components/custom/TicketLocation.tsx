import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Configure Leaflet's default marker icons for Vite.
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface TicketLocationMapProps {
  latitude: number;
  longitude: number;
}

export const TicketLocationMap = ({
  latitude,
  longitude,
}: TicketLocationMapProps) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const hasValidCoords =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  useEffect(() => {
    const container = mapContainerRef.current;

    if (!container || !hasValidCoords) return;

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: 15,

      // Disable all map interactions.
      zoomControl: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      dragging: false,
      touchZoom: false,
      keyboard: false,
      boxZoom: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    // Default Leaflet marker.
    L.marker([latitude, longitude]).addTo(map);

    map.invalidateSize();

    return () => {
      map.remove();
    };
  }, [latitude, longitude, hasValidCoords]);

  if (!hasValidCoords) {
    return null;
  }

  return (
    <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs overflow-hidden">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border flex items-start gap-2.5">
        <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div>
          <h2 className="text-[13px] font-semibold text-foreground">
            Ticket Location
          </h2>

          <p className="text-xs text-muted-foreground mt-0.5">
            Reported geographical location of this ticket.
          </p>
        </div>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-64 sm:h-72 z-0"
      />
    </section>
  );
};
