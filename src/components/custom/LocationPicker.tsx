import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix Leaflet's default marker icons when using bundlers (Vite/Webpack)
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export interface LatLng {
  lat: number;
  lng: number;
}

interface LocationPickerProps {
  value?: LatLng | null;
  onChange?: (pos: LatLng) => void;
  height?: string;
  zoom?: number;
}

type Status = "idle" | "locating" | "denied" | "unsupported" | "error";

const FALLBACK_CENTER: LatLng = { lat: 27.7172, lng: 85.324 }; // Kathmandu
const DEFAULT_ZOOM = 15;

const hasGeolocation = () =>
  typeof navigator !== "undefined" && "geolocation" in navigator;

export default function LocationPicker({
  value,
  onChange,
  height = "400px",
  zoom = DEFAULT_ZOOM,
}: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  const [internalPos, setInternalPos] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<Status>(() =>
    !value && hasGeolocation() ? "locating" : "idle"
  );
  const [error, setError] = useState("");

  // Controlled value wins; otherwise use internal state
  const position = value ?? internalPos;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const updatePosition = useCallback(
    (latlng: LatLng, { pan = false }: { pan?: boolean } = {}) => {
      const pos = { lat: latlng.lat, lng: latlng.lng };
      setInternalPos(pos);
      markerRef.current?.setLatLng(pos);
      if (pan && mapRef.current) {
        mapRef.current.setView(pos, mapRef.current.getZoom());
      }
      onChangeRef.current?.(pos);
    },
    []
  );

  // Only calls setState inside geolocation callbacks (never synchronously)
  const requestLocation = useCallback(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("idle");
        setError("");
        updatePosition(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          { pan: true }
        );
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setStatus(denied ? "denied" : "error");
        setError(
          denied
            ? "Location permission denied. Click the map to pick a location."
            : "Couldn't get your location. Click the map to pick one."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [updatePosition]);

  // Button handler (event handler, so sync setState is fine)
  const handleLocateClick = () => {
    if (!hasGeolocation()) {
      setStatus("unsupported");
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setStatus("locating");
    setError("");
    requestLocation();
  };

  // Initialise map once
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    const start = value ?? FALLBACK_CENTER;

    const map = L.map(containerRef.current).setView(
      [start.lat, start.lng],
      zoom
    );
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const marker = L.marker([start.lat, start.lng], { draggable: true }).addTo(
      map
    );
    markerRef.current = marker;

    marker.on("dragend", () => updatePosition(marker.getLatLng()));
    map.on("click", (e: L.LeafletMouseEvent) => updatePosition(e.latlng));

    // Use the user's current location on first load (unless a value was given)
    if (!value && hasGeolocation()) requestLocation();

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync map/marker when parent changes `value` (no setState here)
  useEffect(() => {
    const marker = markerRef.current;
    const map = mapRef.current;
    if (!value || !marker || !map) return;
    const cur = marker.getLatLng();
    if (cur.lat !== value.lat || cur.lng !== value.lng) {
      marker.setLatLng(value);
      map.setView(value, map.getZoom());
    }
  }, [value]);

  return (
    <div style={{ width: "100%" }}>
      <div
        ref={containerRef}
        style={{ height, width: "100%", borderRadius: 8, zIndex: 0 }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginTop: 8,
          fontSize: 14,
        }}
      >
        <span>
          {position
            ? `Lat: ${position.lat.toFixed(6)}, Lng: ${position.lng.toFixed(6)}`
            : "No location selected"}
        </span>
        <button
          type="button"
          onClick={handleLocateClick}
          disabled={status === "locating"}
        >
          {status === "locating" ? "Locating…" : "Use my location"}
        </button>
      </div>

      {error && (
        <p style={{ color: "#b45309", fontSize: 13, margin: "6px 0 0" }}>
          {error}
        </p>
      )}
    </div>
  );
}
