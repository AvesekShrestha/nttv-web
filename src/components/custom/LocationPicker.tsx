import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Loader2, X } from "lucide-react";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import { MapThemeToggle } from "@/components/custom/MapThemeToggle";
import { useMapTheme, type MapTheme } from "@/hooks/useMapTheme";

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
  onChange?: (pos: LatLng | null) => void;
  height?: string;
  zoom?: number;
  /** Auto-request geolocation on mount only if true (default: false) */
  autoLocate?: boolean;
  defaultTheme?: MapTheme;
}

type Status = "idle" | "locating" | "denied" | "unsupported" | "error";

const FALLBACK_CENTER: LatLng = { lat: 27.7172, lng: 85.324 }; // Kathmandu
const DEFAULT_ZOOM = 15;

const hasGeolocation = () =>
  typeof navigator !== "undefined" && "geolocation" in navigator;

export default function LocationPicker({
  value,
  onChange,
  height = "220px",
  zoom = DEFAULT_ZOOM,
  autoLocate = false,
  defaultTheme = "light",
}: LocationPickerProps) {
  const { mapTheme, isDark, toggleMapTheme } = useMapTheme(defaultTheme);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const hasUserPickedRef = useRef(false);
  const geoSeqRef = useRef(0);

  const [internalPos, setInternalPos] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const isControlled = value !== undefined;
  const position = isControlled ? value : internalPos;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const setMarkerPosition = useCallback(
    (latlng: LatLng | null, { pan = false }: { pan?: boolean } = {}) => {
      const map = mapRef.current;
      if (!map) return;

      if (!latlng) {
        markerRef.current?.remove();
        markerRef.current = null;
        return;
      }

      if (!markerRef.current) {
        const marker = L.marker([latlng.lat, latlng.lng], {
          draggable: true,
        }).addTo(map);
        marker.on("dragend", () => {
          hasUserPickedRef.current = true;
          const next = marker.getLatLng();
          const pos = { lat: next.lat, lng: next.lng };
          if (!isControlled) setInternalPos(pos);
          setError("");
          onChangeRef.current?.(pos);
        });
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([latlng.lat, latlng.lng]);
      }

      if (pan) {
        map.setView([latlng.lat, latlng.lng], Math.max(map.getZoom(), zoom));
      }
    },
    [isControlled, zoom],
  );

  const updatePosition = useCallback(
    (latlng: LatLng, { pan = false }: { pan?: boolean } = {}) => {
      hasUserPickedRef.current = true;
      const pos = { lat: latlng.lat, lng: latlng.lng };
      if (!isControlled) setInternalPos(pos);
      setMarkerPosition(pos, { pan });
      setError("");
      onChangeRef.current?.(pos);
    },
    [isControlled, setMarkerPosition],
  );

  const requestLocation = useCallback(
    (force = false) => {
      if (!hasGeolocation()) {
        setStatus("unsupported");
        setError("Geolocation is not supported by this browser.");
        return;
      }

      const reqId = ++geoSeqRef.current;
      setStatus("locating");
      setError("");

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (reqId !== geoSeqRef.current) return;
          setStatus("idle");
          // Don't clobber a manual pin if auto-locate resolved late
          if (!force && hasUserPickedRef.current) return;
          updatePosition(
            { lat: pos.coords.latitude, lng: pos.coords.longitude },
            { pan: true },
          );
        },
        (err) => {
          if (reqId !== geoSeqRef.current) return;
          const denied = err.code === err.PERMISSION_DENIED;
          setStatus(denied ? "denied" : "error");
          setError(
            denied
              ? "Location permission denied. Click the map to drop a pin."
              : "Couldn't get your location. Click the map to drop a pin.",
          );
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
      );
    },
    [updatePosition],
  );

  // Initialise map once + keep tiles sized when wizard step mounts/resizes
  useEffect(() => {
    const container = containerRef.current;
    if (mapRef.current || !container) return;

    const start = value ?? FALLBACK_CENTER;
    const map = L.map(container).setView([start.lat, start.lng], zoom);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    if (value) {
      setMarkerPosition(value);
    }

    map.on("click", (e: L.LeafletMouseEvent) =>
      updatePosition(e.latlng, { pan: false }),
    );

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    if (autoLocate && !value) {
      requestLocation(false);
    }

    return () => {
      geoSeqRef.current += 1;
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external `value` changes (controlled mode only)
  useEffect(() => {
    if (!isControlled) return;
    const map = mapRef.current;
    if (!map) return;

    if (!value) {
      setMarkerPosition(null);
      return;
    }

    const cur = markerRef.current?.getLatLng();
    if (!cur || cur.lat !== value.lat || cur.lng !== value.lng) {
      setMarkerPosition(value, { pan: true });
    }
  }, [isControlled, value, setMarkerPosition]);

  const handleClear = () => {
    geoSeqRef.current += 1;
    hasUserPickedRef.current = false;
    setStatus("idle");
    setError("");
    if (!isControlled) setInternalPos(null);
    setMarkerPosition(null);
    onChangeRef.current?.(null);
  };

  return (
    <div className="w-full space-y-2">
      <div
        data-map-theme={mapTheme}
        style={{ height }}
        className="relative z-0 isolate w-full overflow-hidden rounded-xl border border-border"
      >
        <div ref={containerRef} className="relative z-0 isolate h-full w-full" />
        <MapThemeToggle isDark={isDark} onToggle={toggleMapTheme} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="tabular-nums text-muted-foreground">
          {position
            ? `Lat: ${position.lat.toFixed(6)}, Lng: ${position.lng.toFixed(6)}`
            : "Click the map or drag a pin to set location"}
        </span>

        <div className="flex items-center gap-2">
          {position && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-destructive"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => requestLocation(true)}
            disabled={status === "locating"}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
          >
            {status === "locating" ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {status === "locating" ? "Locating…" : "Use my location"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-warning">
          {error}
        </p>
      )}
    </div>
  );
}
