import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { LatLng } from "@/components/site/MapPicker";
import { Button } from "@/components/ui/button";

const CAIRO: LatLng = { lat: 30.0444, lng: 31.2357 };

const pinIcon = L.divIcon({
  className: "",
  iconSize: [36, 46],
  iconAnchor: [18, 44],
  html: `<svg viewBox="0 0 36 46" width="36" height="46" xmlns="http://www.w3.org/2000/svg"><path d="M18 45C9 32 3 25 3 17a15 15 0 0 1 30 0c0 8-6 15-15 28z" fill="var(--plum)" stroke="var(--cream)" stroke-width="2.5"/><circle cx="18" cy="17" r="5.5" fill="var(--salmon)"/></svg>`,
});

export default function LeafletMap({
  value,
  onChange,
}: {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const start = value ?? CAIRO;
    const map = L.map(container, { scrollWheelZoom: false }).setView([start.lat, start.lng], value ? 16 : 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    map.on("click", (event) => {
      onChangeRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // the map is created once; later positions arrive through the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    if (!markerRef.current) {
      const marker = L.marker([value.lat, value.lng], { icon: pinIcon, draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const position = marker.getLatLng();
        onChangeRef.current({ lat: position.lat, lng: position.lng });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([value.lat, value.lng]);
    }
  }, [value]);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setLocateError("Your phone did not share its location. Tap the map to place the pin instead.");
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = { lat: position.coords.latitude, lng: position.coords.longitude };
        onChangeRef.current(next);
        mapRef.current?.setView([next.lat, next.lng], 17);
        setLocating(false);
      },
      () => {
        setLocateError("We could not read your location. Tap the map to place the pin instead.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div>
      <div
        ref={containerRef}
        data-testid="delivery-map"
        className="h-72 w-full overflow-hidden rounded-3xl border"
        aria-label="Map. Tap to place your delivery pin."
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={locate} disabled={locating}>
          <LocateFixed />
          {locating ? "Finding you…" : "Use my location"}
        </Button>
        <p className="text-xs text-muted-foreground">
          {value ? "Pin placed. Drag it or tap the map to move it." : "Tap the map where we should deliver."}
        </p>
      </div>
      {locateError && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {locateError}
        </p>
      )}
    </div>
  );
}
