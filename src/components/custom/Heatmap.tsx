import { useEffect, useRef } from "react";
import * as L from "leaflet";
import { HeatLayer } from "leaflet.heat";

import "leaflet/dist/leaflet.css";

import { MapThemeToggle } from "@/components/custom/MapThemeToggle";
import { useMapTheme, type MapTheme } from "@/hooks/useMapTheme";
import type { TicketMapResponseDTO } from "@/types/ticket.type";

interface TicketHeatmapProps {
  data?: TicketMapResponseDTO;
  height?: string;
  defaultTheme?: MapTheme;
}

export default function TicketHeatmap({
  data,
  height = "400px",
  defaultTheme = "light",
}: TicketHeatmapProps) {
  const { mapTheme, isDark, toggleMapTheme } = useMapTheme(defaultTheme);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heatLayerRef = useRef<(HeatLayer & L.Layer) | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current).setView([27.7172, 85.324], 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const heatLayer = new HeatLayer([], {
      radius: 25,
      blur: 20,
      minOpacity: 0.35,
    }) as HeatLayer & L.Layer;

    heatLayer.addTo(map);

    mapRef.current = map;
    heatLayerRef.current = heatLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      heatLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    mapRef.current?.invalidateSize();
  }, [height]);

  // Update heatmap when backend data changes
  useEffect(() => {
    if (!mapRef.current || !heatLayerRef.current) return;

    const points = (data?.points ?? [])
      .filter(
        ({ latitude, longitude }) =>
          Number.isFinite(latitude) &&
          Number.isFinite(longitude) &&
          latitude >= -90 &&
          latitude <= 90 &&
          longitude >= -180 &&
          longitude <= 180,
      )
      .map(
        ({ latitude, longitude }) =>
          [latitude, longitude, 1] as [number, number, number],
      );

    heatLayerRef.current.setLatLngs(points);

    if (points.length > 0) {
      mapRef.current.fitBounds(
        L.latLngBounds(
          points.map(([latitude, longitude]) => [latitude, longitude]),
        ),
        { padding: [30, 30], maxZoom: 14 },
      );
    }
  }, [data]);

  return (
    <div
      data-map-theme={mapTheme}
      className="relative z-0 isolate w-full overflow-hidden rounded-xl"
      style={{ height }}
    >
      <div ref={containerRef} className="relative z-0 isolate h-full w-full" />
      <MapThemeToggle isDark={isDark} onToggle={toggleMapTheme} />
    </div>
  );
}
