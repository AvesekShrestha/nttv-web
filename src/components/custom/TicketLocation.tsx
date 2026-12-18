import { useEffect, useRef } from "react";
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

  useEffect(() => {
    const container = mapContainerRef.current;

    if (!container) return;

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
  }, [latitude, longitude]);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Ticket Location
        </h2>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Reported geographical location of this ticket.
        </p>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-64 sm:h-72 z-0"
      />
    </section>
  );
};

